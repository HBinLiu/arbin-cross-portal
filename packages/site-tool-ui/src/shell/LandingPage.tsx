import type { SiteToolConfig } from "../configs";
import { buttonVariants } from "../components/ui/button";
import { t, UI, type Locale } from "../locale";
import { landingPains, landingSteps, landingTrust, type LandingBlock } from "./landingCopy";

export type LandingPageProps = {
  config: SiteToolConfig;
  locale: Locale;
};

export function LandingPage({ config, locale }: LandingPageProps) {
  const pains = landingPains(config.toolId);
  const steps = landingSteps(config);
  const trust = landingTrust(config);

  return (
    <main className="bg-background text-foreground">
      <div className="mx-auto flex max-w-5xl flex-col gap-16 px-4 py-16">
        <section className="flex max-w-3xl flex-col items-start gap-4" aria-labelledby="landing-hero">
          <p className="text-sm font-medium text-muted-foreground">{config.brand}</p>
          <h1 id="landing-hero" className="text-4xl font-semibold tracking-tight">
            {t(config.tagline, locale)}
          </h1>
          <p className="text-lg leading-relaxed">{t(config.description, locale)}</p>
          <p className="text-muted-foreground">{t(UI.heroSupport, locale)}</p>
          <a href="/tool" className={buttonVariants({ size: "lg" })}>
            {t(UI.tryIt, locale)}
          </a>
          <p className="text-sm leading-relaxed text-muted-foreground">{t(config.disclaimer, locale)}</p>
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="landing-pains">
          <h2 id="landing-pains" className="text-2xl font-semibold tracking-tight">
            {t(UI.painTitle, locale)}
          </h2>
          <ul className="grid list-none gap-4 p-0 sm:grid-cols-3">
            {pains.map((block) => (
              <BlockCard key={block.title.en} block={block} locale={locale} />
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="landing-how">
          <h2 id="landing-how" className="text-2xl font-semibold tracking-tight">
            {t(UI.howTitle, locale)}
          </h2>
          <ol className="grid list-none gap-4 p-0 sm:grid-cols-3">
            {steps.map((block, index) => (
              <li key={block.title.en} className="rounded-lg border bg-card p-4 text-card-foreground">
                <p className="text-sm text-muted-foreground">{index + 1}</p>
                <h3 className="mt-2 font-medium">{t(block.title, locale)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(block.body, locale)}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="flex flex-col gap-6" aria-labelledby="landing-trust">
          <h2 id="landing-trust" className="text-2xl font-semibold tracking-tight">
            {t(UI.trustTitle, locale)}
          </h2>
          <ul className="grid list-none gap-4 p-0 sm:grid-cols-3">
            {trust.map((block) => (
              <BlockCard key={block.title.en} block={block} locale={locale} />
            ))}
          </ul>
        </section>

        <section className="flex max-w-3xl flex-col items-start gap-4" aria-labelledby="landing-close">
          <h2 id="landing-close" className="text-2xl font-semibold tracking-tight">
            {t(UI.readyTitle, locale)}
          </h2>
          <p className="leading-relaxed text-muted-foreground">{t(UI.readyBody, locale)}</p>
          <a href="/tool" className={buttonVariants({ size: "lg" })}>
            {t(UI.tryIt, locale)}
          </a>
        </section>
      </div>
    </main>
  );
}

function BlockCard({ block, locale }: { block: LandingBlock; locale: Locale }) {
  return (
    <li className="rounded-lg border bg-card p-4 text-card-foreground">
      <h3 className="font-medium">{t(block.title, locale)}</h3>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t(block.body, locale)}</p>
    </li>
  );
}
