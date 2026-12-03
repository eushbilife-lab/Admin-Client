import Input from "@core/basic-components/Input";

function rowsOf(value: unknown) {
  return Array.isArray(value) ? value : [];
}

function textOf(value: unknown) {
  if (Array.isArray(value)) {
    return value
      .map((item) => item?.label || item?.value || "")
      .filter(Boolean)
      .join(", ");
  }
  return typeof value === "string" ? value : "";
}

/** Text like the other pack fields, plus the badge image stored on each certificate. */
export default function CertificateField({ input, label, hint, meta }: any) {
  const rows = rowsOf(input?.value).filter((item) => item?.url);
  const showError = Boolean(meta?.touched && meta?.invalid && meta?.error);
  return (
    <div className="add-food__certs">
      <Input
        label={label}
        name={input?.name}
        value={textOf(input?.value)}
        onChange={(event) => input.onChange(event.target.value)}
        onBlur={input?.onBlur}
        onFocus={input?.onFocus}
        helperText={showError ? meta.error : hint || ""}
        error={showError}
      />
      {rows.length ? (
        <div className="add-food__cert-images">
          {rows.map((item) => (
            <figure key={item.url} className="add-food__cert">
              <img src={item.url} alt={item.label || "Certificate"} />
              <figcaption>{item.label}</figcaption>
            </figure>
          ))}
        </div>
      ) : null}
    </div>
  );
}
