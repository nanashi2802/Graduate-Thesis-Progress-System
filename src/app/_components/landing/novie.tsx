/*
 * Novie in one pose (owner, 13 Dec 2026; DESIGN.md §5.7, F1). Each pose file has its own body size, foot line and
 * centre. Here every pose is placed in one square box with the same body size, the same feet line and the body in
 * the middle. So a change of pose never moves Novie, and only `data-pose` changes.
 */
import type { ComponentPropsWithRef, CSSProperties } from "react";
import { cn } from "@/lib/utils";

/** `scale` makes the body as large as in the standard pose. `foot` and `centre` are parts of the file size. */
const POSES = {
  standard: { scale: 1, foot: 0.935, centre: 0.507 },
  crouch: { scale: 1.18, foot: 0.865, centre: 0.515 },
  jump: { scale: 1.2, foot: 0.851, centre: 0.506 },
  idea: { scale: 1.14, foot: 0.875, centre: 0.492 },
  presentation: { scale: 1.16, foot: 0.873, centre: 0.477 },
  presentation2: { scale: 1.19, foot: 0.882, centre: 0.475 },
  laptop: { scale: 1.19, foot: 0.849, centre: 0.505 },
  focused: { scale: 1.2, foot: 0.829, centre: 0.506 },
  focused2: { scale: 1.19, foot: 0.837, centre: 0.508 },
  think: { scale: 1.16, foot: 0.843, centre: 0.505 },
  think2: { scale: 1.18, foot: 0.844, centre: 0.5 },
  proud: { scale: 1.2, foot: 0.839, centre: 0.497 },
  proud2: { scale: 1.29, foot: 0.848, centre: 0.508 },
};

export type Pose = keyof typeof POSES;

/** The feet line of the box, as a part of its height. */
export const FEET = 0.9375;

const percent = (part: number) => `${(part * 100).toFixed(2)}%`;

function placement(pose: Pose): CSSProperties {
  const { scale, foot, centre } = POSES[pose];
  return { width: percent(scale), left: percent(0.5 - centre * scale), top: percent(FEET - foot * scale) };
}

type NovieProps = ComponentPropsWithRef<"div"> & {
  /** The poses this Novie can take. */
  poses: readonly Pose[];
  pose: Pose;
  /** Leave the files out until `loadPoses`. */
  lazy?: boolean;
};

export function Novie({ poses, pose, lazy = false, className, ...rest }: NovieProps) {
  return (
    <div aria-hidden="true" data-pose={pose} className={cn("novie", className)} {...rest}>
      <span className="novie-shadow" />
      {poses.map((name) => (
        // eslint-disable-next-line @next/next/no-img-element -- small WebP files; all sizes use the same cached file.
        <img
          key={name}
          data-pose-image={name}
          src={lazy ? undefined : `/brand/novie/${name}.webp`}
          alt=""
          width={512}
          height={512}
          draggable={false}
          style={{ ...placement(name), visibility: name === pose ? "visible" : "hidden" }}
        />
      ))}
    </div>
  );
}

const images = (novie: HTMLElement) => [...novie.querySelectorAll<HTMLImageElement>("[data-pose-image]")];

/** Changes the pose at once. A fade would show two Novies. */
export function showPose(novie: HTMLElement, pose: Pose) {
  if (novie.dataset.pose === pose) return;
  novie.dataset.pose = pose;
  for (const image of images(novie)) image.style.visibility = image.dataset.poseImage === pose ? "visible" : "hidden";
}

/** Loads and decodes the poses, so a change of pose does not flash. */
export function loadPoses(novie: HTMLElement, poses?: readonly Pose[]): Promise<unknown> {
  return Promise.all(
    images(novie)
      .filter((image) => !poses || poses.includes(image.dataset.poseImage as Pose))
      .map((image) => {
        if (!image.getAttribute("src")) image.src = `/brand/novie/${image.dataset.poseImage}.webp`;
        return image.decode();
      }),
  );
}
