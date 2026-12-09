import { useId, useState } from "react";
import { Camera, X } from "lucide-react";
import { Button } from "@/components/ui/button";

async function readPhoto(file: File): Promise<string> {
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(new Error("Unable to read photo"));
    reader.onerror = () => reject(new Error("Unable to read photo"));
    reader.readAsDataURL(file);
  });
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Choose a readable image"));
    img.src = source;
  });
  const scale = Math.min(1, 900 / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Unable to prepare photo");
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/webp", 0.75);
}
export function ConditionPhotos({
  label,
  photos,
  onChange,
  disabled = false,
}: {
  label: string;
  photos: string[];
  onChange: (photos: string[]) => void;
  disabled?: boolean;
}) {
  const id = useId();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">{label}</p>
      {photos.length > 0 && (
        <div className="grid grid-cols-3 gap-2">
          {photos.map((photo, index) => (
            <div key={`${index}-${photo.slice(-20)}`} className="relative aspect-square">
              <img
                src={photo}
                alt={`${label} ${index + 1}`}
                className="size-full rounded-xl object-cover"
              />
              {!disabled && (
                <Button
                  variant="secondary"
                  size="icon"
                  aria-label={`Remove ${label.toLowerCase()} ${index + 1}`}
                  className="absolute right-0 top-0"
                  onClick={() => onChange(photos.filter((_, i) => i !== index))}
                >
                  <X />
                </Button>
              )}
            </div>
          ))}
        </div>
      )}
      {!disabled && photos.length < 5 && (
        <>
          <input
            id={id}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="sr-only"
            aria-label={`Upload ${label.toLowerCase()}`}
            disabled={busy}
            onChange={async (e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (!files.length) return;
              setError("");
              setBusy(true);
              try {
                if (
                  files.some(
                    (file) =>
                      file.size > 10 * 1024 * 1024 ||
                      !["image/jpeg", "image/png", "image/webp"].includes(file.type),
                  )
                )
                  throw new Error("Choose JPG, PNG or WebP photos under 10 MB.");
                const additions = await Promise.all(
                  files.slice(0, 5 - photos.length).map(readPhoto),
                );
                onChange([...photos, ...additions]);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Photo upload failed. Try again.");
              } finally {
                setBusy(false);
              }
            }}
          />
          <Button
            variant="outline"
            className="w-full"
            disabled={busy}
            onClick={() => document.getElementById(id)?.click()}
          >
            <Camera />
            {busy ? "Adding photos…" : "Add condition photos"}
          </Button>
        </>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
