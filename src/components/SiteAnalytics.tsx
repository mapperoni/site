import Script from "next/script";

// Keep third-party scripts off the file and coordinate workspaces.
export function SiteAnalytics() {
  if (process.env.VERCEL_ENV !== "production") return null;
  return (
    <>
      <Script async src="https://plausible.io/js/pa-sVKn1Ip27gPPiDSQ7yhE0.js" />
      <Script id="plausible-init">
        {`window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()`}
      </Script>
    </>
  );
}
