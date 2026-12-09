import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { HandCoins, MapPin, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { DigiLockerVerification, ProfileFormFields } from "@/components/AccountDialogs";
import { Logo } from "@/components/Logo";
import { Field, Shell, inputCls } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import {
  accountService,
  DEFAULT_NEIGHBOURHOOD,
  isValidIndianPhone,
  normalizePhoneDigits,
} from "@/lib/account";
import { actions, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/onboarding")({
  head: () => ({
    meta: [
      { title: "Welcome — Loopin" },
      { name: "description", content: "Borrow or rent what you need from people nearby." },
      { property: "og:title", content: "Welcome — Loopin" },
      { property: "og:description", content: "Borrow or rent what you need from people nearby." },
    ],
  }),
  component: OnboardingPage,
});

const SLIDES = [
  {
    title: "Borrow nearby",
    text: "Find cameras, tools, camping gear, and everyday essentials from neighbours minutes away.",
    icon: MapPin,
  },
  {
    title: "Lend and earn",
    text: "Turn idle things into extra income. Set your daily price, deposit, and public pickup spot.",
    icon: HandCoins,
  },
  {
    title: "Safe by design",
    text: "Verified profiles, pickup & return condition photos, and protected deposits on every exchange.",
    icon: ShieldCheck,
  },
] as const;

function OnboardingPage() {
  const s = useStore();
  const nav = useNavigate();
  const step = s.onboarding.step;
  const slideIndex = Math.min(Math.max(s.onboarding.slide, 0), SLIDES.length - 1);

  if (step === "intro") {
    const slide = SLIDES[slideIndex]!;
    const Icon = slide.icon;
    return (
      <Shell nav={false}>
        <div className="flex min-h-screen flex-col justify-between px-6 pb-8 pt-8">
          <div className="flex min-h-11 items-center justify-between">
            {slideIndex === 0 ? <Logo size="medium" className="h-10" /> : <span />}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => actions.setOnboardingStep("phone")}
            >
              Skip
            </Button>
          </div>

          <div className="my-auto flex flex-col items-center py-8 text-center">
            <div className="relative mb-8 grid size-40 place-items-center">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-primary/25 blur-3xl"
              />
              <div className="glass relative grid size-32 place-items-center rounded-[2rem] border border-primary/35 shadow-float">
                <Icon className="size-16 text-primary" strokeWidth={1.75} />
              </div>
            </div>
            <h1 className="font-display text-3xl font-extrabold tracking-tight">{slide.title}</h1>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-muted-foreground">
              {slide.text}
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex justify-center gap-2" aria-label="Intro progress">
              {SLIDES.map((item, idx) => (
                <button
                  key={item.title}
                  type="button"
                  aria-label={`Slide ${idx + 1}: ${item.title}`}
                  aria-current={idx === slideIndex ? "step" : undefined}
                  onClick={() => actions.setOnboardingSlide(idx)}
                  className="grid min-h-11 min-w-7 place-items-center"
                >
                  <span
                    className={cn(
                      "h-2 rounded-full transition-all",
                      idx === slideIndex ? "w-7 bg-primary" : "w-2 bg-muted-foreground/40",
                    )}
                  />
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                className="flex-1"
                onClick={() => actions.setOnboardingStep("phone")}
              >
                Skip
              </Button>
              <Button
                type="button"
                size="lg"
                className="flex-1"
                onClick={() => {
                  if (slideIndex < SLIDES.length - 1) {
                    actions.setOnboardingSlide(slideIndex + 1);
                  } else {
                    actions.setOnboardingStep("phone");
                  }
                }}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      </Shell>
    );
  }

  if (step === "phone") {
    return <PhoneSignupStep />;
  }

  if (step === "profile") {
    return (
      <Shell nav={false}>
        <div className="space-y-6 px-5 pb-10 pt-8">
          <div className="space-y-1 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Step 2 of 3
            </p>
            <h1 className="text-2xl font-bold">Set up your profile</h1>
            <p className="text-sm text-muted-foreground">
              Let neighbours know who they are lending to or borrowing from.
            </p>
          </div>
          <ProfileFormFields
            initial={{
              name: s.user.name,
              username: s.user.username ?? "",
              area: s.user.area || DEFAULT_NEIGHBOURHOOD,
              avatar: s.user.avatar,
            }}
            submitLabel="Continue"
            onSubmit={(values) => {
              actions.saveOnboardingProfile(values);
            }}
          />
        </div>
      </Shell>
    );
  }

  return (
    <Shell nav={false}>
      <div className="flex min-h-screen flex-col justify-center space-y-6 px-5 pb-10 pt-8">
        <div className="space-y-1 text-center">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">Step 3 of 3</p>
          <h1 className="text-2xl font-bold">Trust & safety</h1>
        </div>
        <DigiLockerVerification
          skipLabel="Skip for now"
          onVerified={() => {
            actions.completeOnboarding(true);
            nav({ to: "/", replace: true });
          }}
          onSkip={() => {
            actions.completeOnboarding(false);
            nav({ to: "/", replace: true });
          }}
        />
      </div>
    </Shell>
  );
}

function PhoneSignupStep() {
  const s = useStore();
  const initialDigits = normalizePhoneDigits((s.user.phone ?? "").replace(/^\+91\s*/, ""));
  const [phone, setPhone] = useState(initialDigits);
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");

  const sendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const res = accountService.sendOtp(phone);
    if ("error" in res) {
      setError(res.error);
      return;
    }
    setError("");
    setOtpSent(true);
    toast.success(`Demo OTP sent to +91 ${phone}`);
  };

  const verifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const res = accountService.verifyOtp(phone, otp);
    if ("error" in res) {
      setError(res.error);
      return;
    }
    setError("");
    actions.completePhoneAuth(res.phone);
  };

  return (
    <Shell nav={false}>
      <div className="flex min-h-screen flex-col px-5 pb-10 pt-10">
        <div className="flex flex-col items-center gap-3 pt-2 text-center">
          <Logo size="large" />
          <p className="text-sm font-medium tracking-wide text-muted-foreground">
            Borrow it, don't buy it.
          </p>
        </div>

        <div className="my-auto space-y-6 py-8">
          <div className="space-y-1.5 text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Step 1 of 3
            </p>
            <h1 className="text-2xl font-bold">
              {otpSent ? "Enter verification code" : "Sign up with your phone"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {otpSent
                ? `We sent a 4-digit code to +91 ${phone}`
                : "Verify your mobile number to borrow and lend nearby."}
            </p>
          </div>

          {!otpSent ? (
            <form onSubmit={sendOtp} className="space-y-4">
              <Field label="Mobile number">
                <div className="flex items-center gap-2">
                  <span className="glass grid min-h-11 shrink-0 place-items-center rounded-[14px] border px-3.5 text-sm font-semibold text-foreground">
                    +91
                  </span>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    className={inputCls}
                    value={phone}
                    onChange={(e) => {
                      setPhone(normalizePhoneDigits(e.target.value));
                      setError("");
                    }}
                    placeholder="9876543210"
                    aria-label="Phone number"
                  />
                </div>
              </Field>
              {error && (
                <p role="alert" className="text-xs text-destructive">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                size="lg"
                className="w-full"
                disabled={!isValidIndianPhone(phone)}
              >
                Send OTP
              </Button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="space-y-5">
              <div className="flex justify-center">
                <InputOTP
                  maxLength={4}
                  value={otp}
                  onChange={(value) => {
                    setOtp(value.replace(/\D/g, ""));
                    setError("");
                  }}
                  aria-label="4-digit OTP"
                >
                  <InputOTPGroup className="gap-3">
                    {[0, 1, 2, 3].map((slotIndex) => (
                      <InputOTPSlot
                        key={slotIndex}
                        index={slotIndex}
                        className="h-14 w-14 rounded-2xl border bg-card text-xl font-bold first:rounded-2xl last:rounded-2xl"
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Demo: any 4 digits work (e.g. 1234)
              </p>
              {error && (
                <p role="alert" className="text-center text-xs text-destructive">
                  {error}
                </p>
              )}
              <Button type="submit" size="lg" className="w-full" disabled={otp.length !== 4}>
                Verify & continue
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="w-full"
                onClick={() => {
                  setOtpSent(false);
                  setOtp("");
                  setError("");
                }}
              >
                Change phone number
              </Button>
            </form>
          )}
        </div>
      </div>
    </Shell>
  );
}
