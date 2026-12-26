/** Opens the pages behind `WORKSHOP_INQUIRY_ADMIN_TOKEN` for 12 hours. */
export default function TeamPasswordForm({
  title,
  label,
  button,
  error,
  action,
}: {
  title: string;
  label: string;
  button: string;
  /** Set after a wrong password. */
  error?: string;
  action: (_formData: FormData) => Promise<void>;
}) {
  return (
    <section className="page-container section-space flex flex-col gap-4 text-[var(--color-content-default-primary)]">
      <h1 className="x-large-heading text-[var(--color-content-default-primary)]">{title}</h1>
      <form action={action} className="flex max-w-md flex-col gap-3">
        <label className="medium-label" htmlFor="team-password">
          {label}
        </label>
        <input
          id="team-password"
          name="password"
          type="password"
          autoComplete="current-password"
          className="h-12 rounded-[12px] border border-[var(--color-border-default-tertiary)] bg-black px-4"
        />
        {error ? (
          <p className="small-paragraph text-[var(--color-content-default-utility-negative)]">
            {error}
          </p>
        ) : null}
        <button
          type="submit"
          className="h-12 rounded-full bg-white px-4 font-medium text-black"
        >
          {button}
        </button>
      </form>
    </section>
  );
}
