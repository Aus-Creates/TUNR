export type UserInstallChoice = "DIY" | "GET_HELP" | "SHOP" | "ALREADY_INSTALLED" | "NOT_SURE";
export type InstallDifficultyLabel = "EASY" | "MODERATE" | "HARD" | "EXPERT";

export function installDifficultyLabel(label: InstallDifficultyLabel) {
  const labels: Record<InstallDifficultyLabel, string> = {
    EASY: "Easy",
    MODERATE: "Moderate",
    HARD: "Hard",
    EXPERT: "Expert",
  };
  return labels[label];
}

export function userInstallChoiceLabel(choice: UserInstallChoice) {
  const labels: Record<UserInstallChoice, string> = {
    DIY: "I will DIY this",
    GET_HELP: "I will get help",
    SHOP: "I will use a shop",
    ALREADY_INSTALLED: "Already installed",
    NOT_SURE: "Not sure yet",
  };
  return labels[choice];
}

function textForMatch(input: { title?: string | null; partCategory?: string | null; stageName?: string | null; type?: string | null }) {
  return `${input.title ?? ""} ${input.partCategory ?? ""} ${input.stageName ?? ""} ${input.type ?? ""}`.toLowerCase();
}

export function inferInstallProfileId(input: { title?: string | null; partCategory?: string | null; stageName?: string | null; type?: string | null }) {
  const text = textForMatch(input);
  const type = input.type?.toUpperCase();
  if (type === "INSPECTION" || type === "TESTING") return null;
  if (type === "SERVICE" && !/\b(install|upgrade|swap|kit|replace|conversion)\b/.test(text)) return null;
  if (text.includes("engine swap") || (text.includes("engine") && text.includes("swap"))) return "install-engine-swap";
  if (text.includes("transmission swap") || (text.includes("transmission") && text.includes("swap"))) return "install-transmission-swap";
  if (text.includes("turbo")) return "install-turbo-kit";
  if (text.includes("supercharger")) return "install-supercharger-kit";
  if (text.includes("clutch")) return "install-clutch";
  if (text.includes("header")) return "install-headers";
  if (text.includes("coilover")) return "install-coilovers";
  if (text.includes("lowering spring")) return "install-lowering-springs";
  if (text.includes("shock") || text.includes("strut") || text.includes("suspension")) return "install-coilovers";
  if (text.includes("brake")) return "install-brake-pads-rotors";
  if (text.includes("wheel") || text.includes("tire")) return "install-wheels-tires";
  if (text.includes("radiator") || text.includes("cooling") || text.includes("coolant") || text.includes("fan")) return "install-radiator-cooling";
  if (text.includes("cat-back") || text.includes("catback") || text.includes("exhaust")) return "install-cat-back-exhaust";
  if (text.includes("intake")) return "install-intake";
  if (text.includes("audio") || text.includes("interior")) return "install-audio-interior";
  if (text.includes("exterior") || text.includes("cosmetic") || text.includes("body") || text.includes("paint")) return "install-exterior-cosmetic";
  return null;
}

export function installDifficultyOverview<T extends { installProfile: { difficulty: InstallDifficultyLabel; shopRecommended: boolean } | null }>(items: T[]) {
  const profileItems = items.filter((item) => item.installProfile);
  return {
    easy: profileItems.filter((item) => item.installProfile?.difficulty === "EASY").length,
    moderate: profileItems.filter((item) => item.installProfile?.difficulty === "MODERATE").length,
    hardOrExpert: profileItems.filter((item) => item.installProfile?.difficulty === "HARD" || item.installProfile?.difficulty === "EXPERT").length,
    shopRecommended: profileItems.filter((item) => item.installProfile?.shopRecommended).length,
  };
}
