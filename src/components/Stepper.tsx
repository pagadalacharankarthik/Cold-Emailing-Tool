import Link from "next/link";

export interface StepItem {
  number: 1 | 2 | 3 | 4 | 5;
  title: string;
  href?: string;
}

export function Stepper({
  currentStep,
  founderId,
}: {
  currentStep: 1 | 2 | 3 | 4 | 5;
  founderId?: string;
}) {
  const steps: StepItem[] = [
    { number: 1, title: "Add Background", href: "/start" },
    { number: 2, title: "Find People", href: "/people" },
    {
      number: 3,
      title: "Profile View",
      href: founderId ? `/people/${founderId}` : undefined,
    },
    {
      number: 4,
      title: "Review & Send",
      href: founderId ? `/email/${founderId}` : undefined,
    },
    { number: 5, title: "Track Outreach", href: "/tracker" },
  ];

  return (
    <nav
      aria-label="Outreach workflow steps"
      className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs"
    >
      <ol className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
        {steps.map((step, index) => {
          const isCurrent = step.number === currentStep;
          const isCompleted = step.number < currentStep;

          const badgeClasses = isCurrent
            ? "bg-indigo-600 text-white ring-4 ring-indigo-50"
            : isCompleted
            ? "bg-emerald-600 text-white"
            : "bg-slate-100 text-slate-500";

          const labelClasses = isCurrent
            ? "font-semibold text-slate-900"
            : isCompleted
            ? "font-medium text-slate-700"
            : "font-medium text-slate-500";

          const content = (
            <div className="flex items-center gap-2.5">
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold transition ${badgeClasses}`}
              >
                {isCompleted ? "✓" : step.number}
              </span>
              <span className={`text-xs sm:text-sm ${labelClasses}`}>
                {step.title}
              </span>
            </div>
          );

          return (
            <li key={step.number} className="flex items-center gap-2 sm:gap-3">
              {step.href ? (
                <Link
                  href={step.href}
                  className="rounded-lg px-1.5 py-1 transition hover:bg-slate-50"
                >
                  {content}
                </Link>
              ) : (
                <div className="px-1.5 py-1 opacity-70">{content}</div>
              )}
              {index < steps.length - 1 && (
                <span
                  aria-hidden="true"
                  className="hidden h-px w-6 bg-slate-200 lg:inline-block"
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
