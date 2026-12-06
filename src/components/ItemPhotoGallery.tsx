import { useRef, useState } from "react";
import { Img } from "@/components/loopin";
import { cn } from "@/lib/utils";

export function ItemPhotoGallery({ title, photos }: { title: string; photos: string[] }) {
  const [active, setActive] = useState(0);
  const scroller = useRef<HTMLDivElement>(null);
  const showPhoto = (index: number) => {
    const element = scroller.current;
    if (!element) return;
    element.scrollTo({ left: element.clientWidth * index, behavior: "smooth" });
  };

  return (
    <div className="relative mx-4 mt-4">
      <div
        ref={scroller}
        onScroll={(event) => {
          const element = event.currentTarget;
          if (element.clientWidth) setActive(Math.round(element.scrollLeft / element.clientWidth));
        }}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto rounded-3xl"
        aria-label={`${title} photo gallery`}
      >
        {photos.map((photo, index) => (
          <div key={`${photo.slice(0, 60)}-${index}`} className="w-full shrink-0 snap-center">
            <Img
              src={photo}
              alt={`${title}, photo ${index + 1}`}
              className="aspect-[4/3] w-full rounded-3xl"
            />
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex justify-center" aria-label="Choose a photo">
        {photos.map((_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => showPhoto(index)}
            className="grid size-11 place-items-center rounded-full"
            aria-label={`Show photo ${index + 1}`}
            aria-current={active === index}
          >
            <span
              className={cn(
                "h-2 rounded-full bg-card shadow-card transition-all",
                active === index ? "w-5 bg-primary" : "w-2",
              )}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
