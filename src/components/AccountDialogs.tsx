import { useId, useState } from "react";
import {
  BadgeCheck,
  Camera,
  CheckCircle2,
  ImagePlus,
  Landmark,
  ShieldCheck,
  Trash2,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Field, UserAvatar, inputCls } from "@/components/loopin";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  accountService,
  checkUsernameAvailability,
  DEFAULT_NEIGHBOURHOOD,
  displayNameSchema,
  normalizeUsername,
  readAvatarPhoto,
  upiSchema,
} from "@/lib/account";
import { actions } from "@/lib/store";
import { cn } from "@/lib/utils";

export function ProfileFormFields({
  initial,
  currentUsername,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial: { name: string; username: string; area: string; avatar: string };
  currentUsername?: string | undefined;
  submitLabel: string;
  onSubmit: (values: { name: string; username: string; area: string; avatar: string }) => void;
  onCancel?: () => void;
}) {
  const uploadId = useId();
  const cameraId = useId();
  const [name, setName] = useState(initial.name);
  const [username, setUsername] = useState(initial.username);
  const [area, setArea] = useState(initial.area || DEFAULT_NEIGHBOURHOOD);
  const [avatar, setAvatar] = useState(initial.avatar);
  const [touched, setTouched] = useState<{ name?: boolean; username?: boolean; area?: boolean }>(
    {},
  );
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState("");

  const nameParsed = displayNameSchema.safeParse(name);
  const usernameStatus = checkUsernameAvailability(username, currentUsername);
  const areaValid = area.trim().length >= 2;
  const formValid =
    nameParsed.success && usernameStatus.valid && usernameStatus.available && areaValid;

  const handlePhoto = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setPhotoError("");
    setPhotoBusy(true);
    try {
      const dataUrl = await readAvatarPhoto(file);
      setAvatar(dataUrl);
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : "Could not load photo.");
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setTouched({ name: true, username: true, area: true });
        if (!formValid) return;
        onSubmit({
          name: name.trim(),
          username: username.trim(),
          area: area.trim(),
          avatar,
        });
      }}
    >
      <div className="flex flex-col items-center gap-3">
        <UserAvatar
          src={avatar}
          name={name.trim() || "Loopin"}
          className="size-24 border-4 border-card shadow-card"
          textClassName="text-2xl"
        />
        <div className="flex flex-wrap justify-center gap-2">
          <input
            id={uploadId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-label="Upload profile photo"
            disabled={photoBusy}
            onChange={(e) => {
              void handlePhoto(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            id={cameraId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            capture="user"
            className="sr-only"
            aria-label="Take profile photo with camera"
            disabled={photoBusy}
            onChange={(e) => {
              void handlePhoto(e.target.files);
              e.target.value = "";
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={photoBusy}
            onClick={() => document.getElementById(uploadId)?.click()}
          >
            <ImagePlus className="size-4" />
            Upload photo
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={photoBusy}
            onClick={() => document.getElementById(cameraId)?.click()}
          >
            <Camera className="size-4" />
            Camera
          </Button>
          {avatar && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setAvatar("");
                setPhotoError("");
              }}
            >
              <Trash2 className="size-4" />
              Remove
            </Button>
          )}
        </div>
        <p className="text-xs text-muted-foreground">Optional · Initials shown if no photo added</p>
        {photoError && (
          <p role="alert" className="text-xs text-destructive">
            {photoError}
          </p>
        )}
      </div>

      <div>
        <Field label="Display name">
          <input
            className={inputCls}
            value={name}
            maxLength={30}
            onChange={(e) => {
              setName(e.target.value);
              setTouched((t) => ({ ...t, name: true }));
            }}
            placeholder="e.g. Anshika T."
            aria-label="Display name"
          />
        </Field>
        <p
          className={cn(
            "mt-1 text-xs",
            touched.name && !nameParsed.success ? "text-destructive" : "text-muted-foreground",
          )}
        >
          {touched.name && !nameParsed.success
            ? nameParsed.error.issues[0]?.message
            : `${name.trim().length}/30 · 2–30 characters`}
        </p>
      </div>

      <div>
        <Field label="Username / Loopin ID">
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3.5 text-sm font-semibold text-muted-foreground">
              @
            </span>
            <input
              className={cn(inputCls, "pl-8")}
              value={username}
              maxLength={20}
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              onChange={(e) => {
                setUsername(normalizeUsername(e.target.value));
                setTouched((t) => ({ ...t, username: true }));
              }}
              placeholder="your_loopin_id"
              aria-label="Username"
            />
          </div>
        </Field>
        <div className="mt-1 flex items-center justify-between gap-2 text-xs">
          <span className="text-muted-foreground">Lowercase letters, numbers, underscores</span>
          {username.length > 0 && (
            <span
              className={cn(
                "inline-flex items-center gap-1 font-semibold",
                usernameStatus.valid && usernameStatus.available
                  ? "text-success"
                  : "text-destructive",
              )}
            >
              {usernameStatus.valid ? (
                usernameStatus.available ? (
                  <>
                    <CheckCircle2 className="size-3.5" /> available
                  </>
                ) : (
                  <>
                    <XCircle className="size-3.5" /> taken
                  </>
                )
              ) : (
                usernameStatus.message
              )}
            </span>
          )}
        </div>
      </div>

      <div>
        <Field label="Neighbourhood">
          <input
            className={inputCls}
            value={area}
            maxLength={60}
            onChange={(e) => {
              setArea(e.target.value);
              setTouched((t) => ({ ...t, area: true }));
            }}
            placeholder="Green Park, Delhi"
            aria-label="Neighbourhood"
          />
        </Field>
        {touched.area && !areaValid && (
          <p className="mt-1 text-xs text-destructive">Enter your neighbourhood</p>
        )}
      </div>

      <div className="flex gap-2 pt-2">
        {onCancel && (
          <Button type="button" variant="outline" size="lg" className="flex-1" onClick={onCancel}>
            Cancel
          </Button>
        )}
        <Button type="submit" size="lg" className="flex-1" disabled={!formValid}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function DigiLockerVerification({
  onVerified,
  onSkip,
  skipLabel = "Skip for now",
}: {
  onVerified: () => void;
  onSkip?: () => void;
  skipLabel?: string;
}) {
  const [step, setStep] = useState<"intro" | "confirm">("intro");
  const [busy, setBusy] = useState(false);

  const handleConfirm = () => {
    setBusy(true);
    accountService.verifyWithDigiLocker();
    setBusy(false);
    toast.success("ID verified via DigiLocker (demo)");
    onVerified();
  };

  return (
    <div className="space-y-5">
      <div className="glass space-y-3 rounded-3xl border p-5 text-center">
        <div className="mx-auto grid size-16 place-items-center rounded-2xl bg-primary/15 text-primary shadow-float">
          {step === "intro" ? <ShieldCheck className="size-8" /> : <Landmark className="size-8" />}
        </div>
        <h2 className="text-xl font-bold">
          {step === "intro" ? "Verify with DigiLocker" : "Simulated DigiLocker check"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {step === "intro"
            ? "Confirm your government ID in seconds so neighbours feel confident lending and borrowing."
            : "This is a simulated demo flow with no real DigiLocker connection. Confirm below to mark your profile as ID verified."}
        </p>
      </div>

      <div className="rounded-2xl bg-secondary p-4 text-sm">
        <p className="flex items-center gap-2 font-semibold">
          <BadgeCheck className="size-4 text-primary" />
          Why we ask
        </p>
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
          Verification builds trust across your neighbourhood and protects high-value items. Your ID
          details are never shared with other users.
        </p>
      </div>

      {step === "intro" ? (
        <div className="space-y-2">
          <Button size="lg" className="w-full" onClick={() => setStep("confirm")}>
            Verify with DigiLocker
          </Button>
          {onSkip && (
            <Button variant="ghost" size="lg" className="w-full" onClick={onSkip}>
              {skipLabel}
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <Button size="lg" className="w-full" disabled={busy} onClick={handleConfirm}>
            Complete demo verification
          </Button>
          <Button variant="outline" size="lg" className="w-full" onClick={() => setStep("intro")}>
            Back
          </Button>
        </div>
      )}
    </div>
  );
}

export function DigiLockerDialog({
  open,
  onOpenChange,
  onVerified,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onVerified: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md">
        <DialogHeader className="sr-only">
          <DialogTitle>Verify with DigiLocker</DialogTitle>
          <DialogDescription>Simulated ID verification flow.</DialogDescription>
        </DialogHeader>
        <DigiLockerVerification
          skipLabel="Cancel"
          onSkip={() => onOpenChange(false)}
          onVerified={() => {
            onVerified();
            onOpenChange(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

export function UpiPromptDialog({
  open,
  onOpenChange,
  initialUpi = "",
  onSaved,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialUpi?: string;
  onSaved: (upiId: string) => void;
}) {
  const [upi, setUpi] = useState(initialUpi);
  const [error, setError] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = upiSchema.safeParse(upi);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a valid UPI ID");
      return;
    }
    actions.saveUpiId(parsed.data);
    toast.success("UPI ID saved for payments & deposit refunds");
    onSaved(parsed.data);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-[calc(100%-2rem)] max-w-md">
        <DialogHeader className="text-left">
          <DialogTitle>Add a UPI ID</DialogTitle>
          <DialogDescription>
            Required once for rental payments and automatic deposit refunds after return.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="space-y-4">
          <Field label="UPI ID">
            <input
              className={inputCls}
              value={upi}
              autoCapitalize="none"
              autoCorrect="off"
              onChange={(e) => {
                setUpi(e.target.value);
                setError("");
              }}
              placeholder="e.g. name@okicici"
              aria-label="UPI ID"
            />
          </Field>
          {error && (
            <p role="alert" className="text-xs text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" size="lg" className="flex-1">
              Save & continue
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
