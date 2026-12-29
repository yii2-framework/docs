<?php

declare(strict_types=1);

namespace Yii2Docs\Tools\Model;

use phpDocumentor\Reflection\Php\Factory\ContextStack;
use phpDocumentor\Reflection\Php\Factory\Reducer\Reducer;
use phpDocumentor\Reflection\Php\Property;
use phpDocumentor\Reflection\Php\StrategyContainer;
use PhpParser\Node\Param;
use PhpParser\Node\Stmt\Property as PropertyNode;

/**
 * Records each field during phpDocumentor's parse, before apidoc flattens its visibility to a string.
 * Even phpDocumentor normalizes equal read and write scopes, losing an explicit `public(set)` on `readonly`.
 *
 * @phpstan-type Declaration array{property: Property, promoted: bool, setVisibility: string|null}
 */
final class PropertyDeclarations implements Reducer
{
    /** @var array<string, Declaration> Declarations keyed by fully qualified property name. */
    private array $declarations = [];

    public function reduce(
        ContextStack $context,
        object $object,
        StrategyContainer $strategies,
        ?object $carry,
    ): ?object {
        if ($carry instanceof Property && ($object instanceof PropertyNode || $object instanceof Param)) {
            $this->declarations[(string) $carry->getFqsen()] = [
                'property' => $carry,
                'promoted' => $object instanceof Param,
                'setVisibility' => match (true) {
                    $object->isPrivateSet() => 'private',
                    $object->isProtectedSet() => 'protected',
                    $object->isPublicSet() => 'public',
                    default => null,
                },
            ];
        }

        return $carry;
    }

    /** @return Declaration|null */
    public function get(string $class, string $key): ?array
    {
        return $this->declarations['\\' . $class . '::' . $key] ?? null;
    }
}
