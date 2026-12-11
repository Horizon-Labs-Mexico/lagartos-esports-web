import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSiteContent } from "@/hooks/useSiteContent";
import { countdown, safeContentLink } from "@/lib/site-content";
import heroImage from "@/assets/enc-hero-bg.png";
import phygitalLogo from "@/assets/ENC_LOGO.png.asset.json";

const HeroMatch = () => {
  const { t } = useLanguage();
  const { get } = useSiteContent();
  const targetDate = get("hero", "date", "2026-11-09T00:00:00");
  
  const calculateTimeLeft = () => {
    return countdown(targetDate);
  };

  const [time, setTime] = useState(calculateTimeLeft());

  useEffect(() => {
    setTime(countdown(targetDate));
    const timer = setInterval(() => {
      setTime(countdown(targetDate));
    }, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);

  return (
    <div className="relative h-[600px] overflow-hidden">
      {/* Background Image with Overlay */}
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{
          backgroundImage: `url(${get("hero", "bg", heroImage)})`,
        }}
      >
        <div className="absolute inset-0 bg-gradient-to-r from-background via-background/90 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />
      </div>

      {/* Content */}
      <div className="relative container mx-auto px-6 md:px-8 h-full flex flex-col justify-center">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-card/50 backdrop-blur-sm border border-primary/30 mb-6">
            <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
            <span className="text-sm font-medium text-foreground">{get("hero", "badge", t("hero.upcoming"))}</span>
          </div>

          <h2 className="text-sm font-medium text-muted-foreground mb-2">
            {get("hero", "title", t("hero.tournament"))}
          </h2>

          <div className="mb-8">
            <img
              src={get("hero", "logo", phygitalLogo.url)}
              alt="Esports Nations Cup"
              className="w-full max-w-md h-auto"
            />
          </div>

          {/* Countdown Timer */}
          <div className="flex gap-4 mb-8">
            {[
              { value: time.days, label: t("hero.days") },
              { value: time.hours, label: t("hero.hours") },
              { value: time.minutes, label: t("hero.mins") },
              { value: time.seconds, label: t("hero.secs") },
            ].map((item, index) => (
              <div key={index} className="flex flex-col items-center">
                <div className="bg-card/80 backdrop-blur-sm border border-primary/30 rounded-lg w-20 h-20 flex items-center justify-center">
                  <span className="text-3xl font-bold text-primary">
                    {String(item.value).padStart(2, "0")}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground mt-2">{item.label}</span>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-4">
            <a href={safeContentLink(get("hero", "stream", "https://www.twitch.tv/enc_en"))} target="_blank" rel="noopener noreferrer">
              <Button className="bg-primary text-primary-foreground hover:bg-brand-glow font-semibold">
                {t("hero.watchLive")}
              </Button>
            </a>
            <a href={safeContentLink(get("hero", "info", "https://esportsnationscup.com/en/competitions/2026/eafc"))} target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground">
                {t("hero.tournamentInfo")}
              </Button>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HeroMatch;
