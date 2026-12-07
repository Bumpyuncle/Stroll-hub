type Props = {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string;
  errors?: string[];
  autoComplete?: string;
  placeholder?: string;
};

// A labelled input that shows validation errors under it.
export default function FormField({ label, name, type = "text", defaultValue, errors, autoComplete, placeholder }: Props) {
  const errorId = `${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="label">
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        placeholder={placeholder}
        className="input"
        aria-invalid={errors ? true : undefined}
        aria-describedby={errors ? errorId : undefined}
      />
      {errors && (
        <p id={errorId} className="mt-1 text-sm text-danger">
          {errors[0]}
        </p>
      )}
    </div>
  );
}
