<?php

declare(strict_types=1);

namespace vendor\pkg;

use yii\base\BaseObject;

/** Exposes a computed label. */
interface Labelled
{
    /** Label required by the interface. */
    public string $label { get; }
}

/** Extends the readable contract with writing. */
interface EditableLabel extends Labelled
{
    /** Supports renaming. */
    public string $label { set; }

    /** @internal */
    public string $internalLabel { get; }
}

/** Leaves the label for concrete implementations. */
abstract class AbstractLabel implements Labelled
{
}

/** Satisfies the contract with an ordinary field. */
final class StoredLabel extends AbstractLabel
{
    /** @inheritdoc */
    public string $label;
}

/** Supplies a protected field with private writes. */
trait HasRevision
{
    /** Last saved revision. */
    protected private(set) int $revision = 1;
}

/** Exercises PHP property hooks alongside Yii accessors. */
class PropertyExample extends BaseObject implements Labelled
{
    use HasRevision;

    /**
     * Current state.
     *
     * Only the declaring class can change this value.
     */
    private(set) string $state = 'new';

    /** Value that subclasses may update. */
    public protected(set) string|null $note = null;

    /** Explicitly allows public initialization. */
    public public(set) readonly int $number;

    /** Label built from the current state. */
    public string $label {
        get => strtoupper($this->state);
    }

    /** Optional display name. */
    public string|null $displayName {
        get => $this->note;
    }

    /**
     * Values indexed by name.
     *
     * @var array<string, int>
     */
    public array $values {
        get {
            return ['revision' => $this->revision];
        }
    }

    /** Derived value without a native type. */
    public $alias {
        get => $this->label;
    }

    /** A backed getter leaves ordinary writes available. */
    public string $title = 'draft' {
        get => trim($this->title);
    }

    /** A short setter writes to the backing value. */
    public string $slug {
        set => strtolower($value);
    }

    /** Assignments update the state without exposing a getter. */
    public string $input {
        set {
            $this->state = $value;
        }
    }

    /** Converts an untyped input to the stored string. */
    public $raw {
        set($input) {
            $this->state = (string) $input;
        }
    }

    /** Accessible through hooks with different visibility. */
    public protected(set) string $caption {
        get => $this->state;
        set {
            $this->state = $value;
        }
    }

    /** Accepts a string or an integer. */
    public string $code {
        get => $this->state;
        set(string|int $value) {
            $this->state = (string) $value;
        }
    }

    /** Implementation detail. */
    private string $secret {
        get => $this->state;
    }

    /**
     * Stores the keys and trims the token.
     *
     * @param list<string> $keys Keys supplied at construction.
     * @param string $token Trimmed token.
     */
    public function __construct(
        public private(set) array $keys,
        public private(set) string $token { set => trim($value); },
    ) {
    }

    /** A separate method cannot add a set hook to the declared property. */
    public function setLabel(string $text): void
    {
        $this->state = $text;
    }
}

/** Overrides getters while retaining inherited setters and backing storage. */
final class SpecialExample extends PropertyExample
{
    /** @inheritdoc */
    public array $values {
        get => ['revision' => $this->revision];
    }

    /** @inheritdoc */
    public string $displayName {
        get => $this->note ?? $this->label;
    }

    /** @inheritdoc */
    public string $code {
        get => $this->label;
    }

    /** Uses the backing storage inherited from PropertyExample. */
    public string $title {
        get => $this->label;
    }
}
