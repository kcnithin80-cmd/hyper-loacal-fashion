/**
 * Minimal garment silhouette placeholder matching the uploaded boutique mockups
 * when a product does not have an uploaded photograph yet.
 */
const SILHOUETTE_COLORS = {
  "Silk Wrap Dress": "#5C1F2E",
  "Linen Anarkali": "#284434",
  "Evening Gown": "#1C1B1A",
  "Cotton Midi": "#232A4A",
  "Tailored Linen Shirt": "#6B5E4C",
  "Block-Print Kurta Set": "#A66A2A",
};

export default function DressSilhouette({ name = "", color, size = 140 }) {
  const fill = color || SILHOUETTE_COLORS[name] || "#2D2926";
  return (
    <svg
      width={size}
      height={size * 1.15}
      viewBox="0 0 120 140"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M35 16L48 22L60 32L72 22L85 16L96 37L82 43L76 35L71 58L94 121C74 131 46 131 26 121L49 58L44 35L38 43L24 37L35 16Z"
        fill={fill}
      />
    </svg>
  );
}
