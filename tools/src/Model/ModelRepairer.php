<?php

declare(strict_types=1);

namespace Yii2Docs\Tools\Model;

use phpDocumentor\Reflection\DocBlock\Tags\Param;
use phpDocumentor\Reflection\DocBlock\Tags\Property as PropertyTag;
use phpDocumentor\Reflection\DocBlock\Tags\PropertyRead;
use phpDocumentor\Reflection\DocBlock\Tags\PropertyWrite;
use phpDocumentor\Reflection\Php\Class_;
use phpDocumentor\Reflection\Php\Enum_;
use phpDocumentor\Reflection\Php\Interface_;
use phpDocumentor\Reflection\Php\Method;
use phpDocumentor\Reflection\Php\Property;
use phpDocumentor\Reflection\Php\Trait_;
use yii\apidoc\models\ClassDoc;
use yii\apidoc\models\PropertyDoc;
use yii\apidoc\models\TypeDoc;
use yii\helpers\StringHelper;

use function array_merge;
use function array_filter;
use function array_values;
use function in_array;
use function trim;

/**
 * Repairs gaps of the yii2-apidoc model from reflection, before inheritance is resolved.
 *
 * - A property whose `@var` tag has no description keeps the docblock summary (apidoc overwrites it with the empty
 *   `@var` text).
 * - A constructor-promoted property takes its description and its PHPDoc type (generics) from the constructor `@param`
 *   tag, also when the constructor is private (apidoc skips private methods).
 * - `readonly` classes are recorded and PHP 8.4 interface properties skipped by apidoc are restored.
 * - Private and `@internal` constants are removed (apidoc lists every constant).
 *
 * See {@see $counts} for the repairs included in the generation report.
 */
final class ModelRepairer
{
    /**
     * @var array<string, int> Number of repairs by kind.
     */
    public array $counts = [
        'varSummary' => 0,
        'promotedDescription' => 0,
        'promotedType' => 0,
        'privateConstants' => 0,
    ];

    public function __construct(private readonly ReferenceContext $context)
    {
    }

    /**
     * Applies the repairs to classes, interfaces, traits and enums.
     */
    public function repair(): void
    {
        $types = array_merge(
            $this->context->classes,
            $this->context->interfaces,
            $this->context->traits,
            $this->context->enums,
        );

        foreach ($types as $name => $type) {
            $reflector = $this->context->reflectors[$name] ?? null;

            if ($reflector === null) {
                continue;
            }

            $this->repairConstants($type, $reflector);
            $this->recordPropertyTags($name, $reflector);

            if ($reflector instanceof Class_ || $reflector instanceof Trait_ || $reflector instanceof Interface_) {
                if ($reflector instanceof Class_ && $reflector->isReadOnly()) {
                    $this->context->readonlyTypes[$name] = true;
                }

                $this->repairProperties($type, $reflector);
            }
        }
    }

    private function repairProperties(TypeDoc $type, Class_|Trait_|Interface_ $reflector): void
    {
        $constructor = null;

        foreach ($reflector->getMethods() as $method) {
            if ($method->getName() === '__construct') {
                $constructor = $method;
            }
        }

        $params = $constructor === null ? [] : $this->paramTags($constructor);

        foreach ($reflector->getProperties() as $property) {
            $key = '$' . $property->getName();

            if ($reflector instanceof Interface_ && !$property->getDocBlock()?->hasTag('internal')) {
                $type->properties[$key] ??= new PropertyDoc($type, $property, $this->context, [
                    'sourceFile' => $type->sourceFile,
                    'definedBy' => $type->name,
                ]);
            }

            $doc = $type->properties[$key] ?? null;

            if (!$doc instanceof PropertyDoc || $doc->startLine === null) {
                continue;
            }

            $this->repairSummary($doc, $property);

            // apidoc leaves the type empty for @inheritdoc. A getter may narrow it and a setter may widen it.
            // Leave matching types empty so the parent can still supply a more specific PHPDoc type.
            if ($doc->type === null && $property->getHooks() !== [] && $type instanceof ClassDoc
                && (string) $property->getType() !== (string) $this->parentProperty($type, $key)?->getType()
            ) {
                $doc->type = $property->getType();
            }

            $promoted = $this->context->propertyDeclarations->get($type->name, $key)['promoted'] ?? false;

            if ($promoted && isset($params[$key])) {
                $this->repairPromoted($doc, $params[$key]);
            }

            if (trim((string) $doc->shortDescription) !== '') {
                $this->removeRepairedPropertyWarnings($doc);
            }
        }
    }

    private function parentProperty(ClassDoc $type, string $key): ?Property
    {
        $parent = $type;

        while ($parent->parentClass !== null && isset($this->context->classes[$parent->parentClass])) {
            $parent = $this->context->classes[$parent->parentClass];
            $field = $this->context->propertyDeclarations->get($parent->name, $key)['property'] ?? null;

            if ($field !== null) {
                return $field;
            }
        }

        foreach ($type->interfaces as $interface) {
            $field = $this->context->propertyDeclarations->get($interface, $key)['property'] ?? null;

            if ($field !== null) {
                return $field;
            }
        }

        return null;
    }

    /**
     * Records the access of the `@property*` tags of a type: apidoc keeps the property but not the tag kind, and
     * drops the getter/setter pairing when the tag and a getter coexist ("conflicts with a defined getter").
     */
    private function recordPropertyTags(string $name, Class_|Interface_|Trait_|Enum_ $reflector): void
    {
        $access = [];

        foreach ($reflector->getDocBlock()?->getTags() ?? [] as $tag) {
            $kind = match (true) {
                $tag instanceof PropertyRead => 'read',
                $tag instanceof PropertyWrite => 'write',
                $tag instanceof PropertyTag => 'both',
                default => null,
            };

            if ($kind === null || $tag->getVariableName() === null) {
                continue;
            }

            $key = '$' . $tag->getVariableName();
            $current = $access[$key] ?? null;
            $access[$key] = $current === null ? $kind : ($current === $kind ? $kind : 'both');
        }

        foreach ($access as $key => $kind) {
            $this->context->propertyTagAccess[$name][$key] = match ($kind) {
                'read' => 'read-only',
                'write' => 'write-only',
                default => 'read-write',
            };
        }
    }

    /**
     * Removes only property warnings disproved by the restored source summary or promoted-parameter description.
     * Constructor and unrelated missing documentation diagnostics remain unchanged.
     */
    private function removeRepairedPropertyWarnings(PropertyDoc $doc): void
    {
        $messages = [
            "No docblock for element '{$doc->name}'",
            "No short description for element '{$doc->name}'",
        ];
        $this->context->warnings = array_values(array_filter(
            $this->context->warnings,
            static fn(array $warning): bool => !(
                ($warning['file'] ?? null) === $doc->sourceFile
                && ($warning['line'] ?? null) === $doc->startLine
                && in_array($warning['message'] ?? '', $messages, true)
            ),
        ));
    }

    private function repairSummary(PropertyDoc $doc, Property $property): void
    {
        $docBlock = $property->getDocBlock();

        if ($docBlock === null || trim((string) $doc->shortDescription) !== '') {
            return;
        }

        $summary = trim($docBlock->getSummary());

        if ($summary === '') {
            return;
        }

        $doc->shortDescription = StringHelper::mb_ucfirst($summary);
        $doc->description = $docBlock->getDescription()->render();
        $this->counts['varSummary']++;
    }

    private function repairPromoted(PropertyDoc $doc, Param $param): void
    {
        $description = trim((string) $param->getDescription());

        if ($description !== '' && trim((string) $doc->shortDescription) === '') {
            $doc->shortDescription = StringHelper::mb_ucfirst($description);
            $this->counts['promotedDescription']++;
        }

        $tagType = $param->getType();

        if ($tagType !== null && (string) $tagType !== (string) $doc->type) {
            $doc->type = $tagType;
            $this->counts['promotedType']++;
        }
    }

    /**
     * Returns the `@param` tags of a method by `$name`.
     *
     * @return array<string, Param>
     */
    private function paramTags(Method $method): array
    {
        $tags = [];

        foreach ($method->getDocBlock()?->getTagsByName('param') ?? [] as $tag) {
            if ($tag instanceof Param && $tag->getVariableName() !== null) {
                $tags['$' . $tag->getVariableName()] = $tag;
            }
        }

        return $tags;
    }

    /**
     * Removes private and `@internal` constants from the model.
     */
    private function repairConstants(TypeDoc $type, Class_|Interface_|Trait_|Enum_ $reflector): void
    {
        foreach ($reflector->getConstants() as $constant) {
            $name = $constant->getName();
            $internal = $constant->getDocBlock()?->hasTag('internal') ?? false;

            if (!in_array((string) $constant->getVisibility(), ['private'], true) && !$internal) {
                continue;
            }

            if (isset($type->constants[$name]) || isset($type->events[$name])) {
                unset($type->constants[$name], $type->events[$name]);
                $this->counts['privateConstants']++;
            }
        }
    }
}
