import type { City } from "./greeting";

export type Prefs = {
  nickname: string;
  about: string;
  language: "auto" | "english" | "pidgin";
  length: "short" | "balanced" | "detailed";
  tone: "playful" | "balanced" | "serious";
  theme: "system" | "light" | "dark";
  textSize: "small" | "normal" | "large";
  enterSends: boolean;
  city: City; // for weather greetings
  avatar: string; // small image kept in this browser
};

export const DEFAULT_PREFS: Prefs = {
  nickname: "", about: "", language: "auto", length: "balanced", tone: "balanced",
  theme: "system", textSize: "normal", enterSends: true, avatar: "", city: "lagos",
};
