import { createTheme } from "@mantine/core";
import type { MantineColorsTuple } from "@mantine/core";
import type { Day } from "core";

// Le monde « menu de cantine » : papier blanc, encre presque noire, une couleur franche par soir de la semaine.
// Chaque couleur de jour passe le contraste AA (4,5:1) avec son texte, même en petit.

export const INK = "#1A1A1A";
export const MUTED = "#595954";
export const PAPER = "#FFFFFF";
export const LINE = "#1A1A1A";
export const SOFT_LINE = "#D9D9D4";

// `short` : l'étiquette de la bande, comme sur le menu affiché à l'école.
export const DAY_COLORS: Record<Day, { background: string; text: string; short: string }> = {
  mon: { background: "#D93A30", text: "#FFFFFF", short: "LUN" },
  tue: { background: "#F29A1F", text: INK, short: "MAR" },
  wed: { background: "#2B8039", text: "#FFFFFF", short: "MER" },
  thu: { background: "#2E6FD8", text: "#FFFFFF", short: "JEU" },
  fri: { background: "#7B4FC9", text: "#FFFFFF", short: "VEN" },
  sat: { background: "#0F7480", text: "#FFFFFF", short: "SAM" },
  sun: { background: "#A8327A", text: "#FFFFFF", short: "DIM" },
};

const ink: MantineColorsTuple = [
  "#F4F4F2",
  "#E7E7E4",
  "#CFCFCB",
  "#B2B2AD",
  "#8E8E89",
  "#6B6B66",
  "#4A4A46",
  "#2F2F2C",
  "#1A1A1A",
  "#0D0D0D",
];

// Les constats gardent leur sens partout : rouge foncé pour une erreur, ambre pour un avertissement. Le rouge d'erreur
// est plus sombre que la bande du lundi, et une bande porte toujours son nom de jour.
const danger: MantineColorsTuple = [
  "#FDECEA",
  "#FAD4D0",
  "#F2A8A1",
  "#E97B71",
  "#DE5448",
  "#CF3A2D",
  "#B42318",
  "#961C13",
  "#77160F",
  "#58100B",
];

const amber: MantineColorsTuple = [
  "#FFF6E5",
  "#FFEBC7",
  "#FFD88F",
  "#FFC457",
  "#F7AE2C",
  "#E0951A",
  "#B87413",
  "#93590E",
  "#7A4300",
  "#5C3200",
];

export const theme = createTheme({
  fontFamily: "Nunito, system-ui, sans-serif",
  headings: {
    fontFamily: "Nunito, system-ui, sans-serif",
    fontWeight: "800",
    sizes: {
      h1: { fontSize: "2rem", lineHeight: "1.15" },
      h2: { fontSize: "1.625rem", lineHeight: "1.2" },
      h3: { fontSize: "1.25rem", lineHeight: "1.25" },
      h4: { fontSize: "1.0625rem", lineHeight: "1.3" },
    },
  },
  black: INK,
  white: PAPER,
  colors: { ink, red: danger, yellow: amber },
  primaryColor: "ink",
  primaryShade: 8,
  defaultRadius: "md",
  radius: { xs: "4px", sm: "6px", md: "10px", lg: "14px", xl: "20px" },
  cursorType: "pointer",
  focusRing: "auto",
  components: {
    Button: { defaultProps: { fw: 800 } },
  },
});
