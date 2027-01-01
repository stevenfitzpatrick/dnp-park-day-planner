import type { CSSProperties } from "react";
import iceMountain from "../../../assets/scene/ice-mountain.svg";
import mineCar from "../../../assets/scene/mine-car.svg";
import mineEngine from "../../../assets/scene/mine-engine.svg";
import northernLights from "../../../assets/scene/northern-lights.svg";
import pirateArm from "../../../assets/scene/pirate-arm.svg";
import pirateCaptain from "../../../assets/scene/pirate-captain.svg";
import pirateFlag from "../../../assets/scene/pirate-flag.svg";
import pirateLookout from "../../../assets/scene/pirate-lookout.svg";
import pirateMate from "../../../assets/scene/pirate-mate.svg";
import pirateShip from "../../../assets/scene/pirate-ship.svg";
import shipClouds from "../../../assets/scene/ship-clouds.svg";

type PartStyle = CSSProperties & Record<`--${string}`, string | number>;
type Box = { x: number; y: number; width: number; height: number };

const picture = (file: string, { x, y, width, height }: Box, delay = "0s"): PartStyle => ({
  "--picture": `url("${file}")`,
  "--x": x,
  "--y": y,
  "--width": width,
  "--height": height,
  "--delay": delay,
});

const at = (x: number, y: number, tilt: number) =>
  `translate(calc(var(--unit) * ${x}), calc(var(--unit) * ${y})) rotate(${tilt}deg)`;

const mineCars: PartStyle[] = [
  { "--picture": `url("${mineEngine}")`, "--delay": "1s", transform: at(258, 113, 7.1) },
  { "--picture": `url("${mineCar}")`, "--delay": "1.58s", transform: at(218, 105, 14.8) },
  { "--picture": `url("${mineCar}")`, "--delay": "2.16s", transform: at(178, 94, 16.5) },
  { "--picture": `url("${mineCar}")`, "--delay": "2.74s", transform: at(138, 83, 11.3) },
];

const smokeDelays = ["0s", "-0.5s", "-1s"];

type LandmarkProps = { visitors: boolean };

function ThunderMountain({ visitors }: LandmarkProps) {
  return (
    <div className="landmark thunder">
      {visitors && (
        <div className="mine-track">
          {mineCars.map((style, order) => (
            <span key={style.transform} className="mine-car" style={style}>
              {order === 0 &&
                smokeDelays.map((delay) => {
                  const puff: PartStyle = { "--delay": delay };
                  return <span key={delay} className="mine-smoke" style={puff} />;
                })}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

type Sparkle = { x: number; y: number; size: number; delay: string };

function Sparkles({ sparkles }: { sparkles: Sparkle[] }) {
  return sparkles.map(({ x, y, size, delay }) => {
    const style: PartStyle = { "--x": x, "--y": y, "--size": size, "--delay": delay };
    return <span key={delay} className="landmark-sparkle" style={style} />;
  });
}

const palaceSparkles: Sparkle[] = [
  { x: 222, y: 42, size: 20, delay: "0s" },
  { x: 300, y: 10, size: 24, delay: "-0.9s" },
  { x: 318, y: 74, size: 16, delay: "-1.7s" },
  { x: 236, y: 84, size: 15, delay: "-2.5s" },
];

const snowfall = [
  { x: 130, delay: "0s" },
  { x: 400, delay: "-0.7s" },
  { x: 210, delay: "-1.5s" },
  { x: 480, delay: "-2.2s" },
  { x: 320, delay: "-2.9s" },
  { x: 60, delay: "-3.6s" },
  { x: 440, delay: "-4.3s" },
  { x: 260, delay: "-5.2s" },
];

function IceMountain() {
  return (
    <div className="landmark ice-mountain">
      <span
        className="landmark-part northern-lights"
        style={picture(northernLights, { x: -40, y: -118, width: 700, height: 318 })}
      />
      <span
        className="landmark-part"
        style={picture(iceMountain, { x: 0, y: 0, width: 580, height: 345 })}
      />
      <span className="palace-glow" />
      <Sparkles sparkles={palaceSparkles} />
      {snowfall.map(({ x, delay }) => {
        const style: PartStyle = { "--x": x, "--delay": delay };
        return <span key={delay} className="mountain-snow" style={style} />;
      })}
    </div>
  );
}

const wake: Sparkle[] = [
  { x: 14, y: 236, size: 26, delay: "0s" },
  { x: -14, y: 262, size: 20, delay: "-0.6s" },
  { x: -34, y: 226, size: 16, delay: "-1.2s" },
  { x: -52, y: 254, size: 13, delay: "-1.9s" },
  { x: 2, y: 204, size: 14, delay: "-2.6s" },
];

function PirateShip() {
  return (
    <div className="landmark pirates">
      <Sparkles sparkles={wake} />
      <div className="ship-sway">
        <span
          className="landmark-part pirate-hop"
          style={picture(pirateCaptain, { x: 46, y: 92, width: 56, height: 73 })}
        />
        <span
          className="landmark-part"
          style={picture(pirateShip, { x: 0, y: 0, width: 480, height: 345 })}
        />
        <span
          className="landmark-part pirate-flag"
          style={picture(pirateFlag, { x: 232, y: -6, width: 62, height: 40 })}
        />
        <span
          className="landmark-part pirate-hop"
          style={picture(pirateMate, { x: 196, y: 154, width: 54, height: 70 }, "-0.8s")}
        >
          <span
            className="landmark-part pirate-arm"
            style={picture(pirateArm, { x: 32, y: 8, width: 44, height: 44 })}
          />
        </span>
        <span
          className="landmark-part pirate-hop"
          style={picture(pirateLookout, { x: 344, y: 140, width: 72, height: 68 }, "-1.6s")}
        />
        <span className="ship-lantern" />
      </div>
      <span
        className="landmark-part ship-clouds"
        style={picture(shipClouds, { x: -10, y: 246, width: 480, height: 120 })}
      />
    </div>
  );
}

const landmarks = [ThunderMountain, IceMountain, PirateShip];
const LandmarkForThisVisit = landmarks[Math.floor(Math.random() * landmarks.length)];

export function Landmark({ visitors }: LandmarkProps) {
  return LandmarkForThisVisit && <LandmarkForThisVisit visitors={visitors} />;
}
