# Design Tokens

Extracted from the approved v1 mockups:

| Token | Hex | Usage |
| :--- | :--- | :--- |
| `--color-ivory` | `#F8F4ED` | Mobile home background, web dashboard canvas, customer web background |
| `--color-charcoal` | `#161513` | Mobile product detail background, shop dashboard sidebar, active category pill |
| `--color-gold` | `#C5A25D` | Active nav links, prices, selected size chip, primary `Reserve for pickup` button |
| `--color-gold-dark` | `#8E6F32` | Accessible gold text on light ivory backgrounds |
| `--color-surface-light` | `#FFFFFF` | KPI cards, order tables, search input |
| `--color-surface-muted` | `#EFECE6` | Inactive category pills, placeholder card tint |
| `--color-surface-dark` | `#262420` | Inactive size chips on charcoal background |
| `--color-text-dark` | `#161513` | Primary text on light backgrounds |
| `--color-text-muted` | `#6E6A63` | Secondary metadata (`Boutique A · 1.2 km`) |
| `--color-text-light` | `#F8F4ED` | Primary text on charcoal backgrounds |
| `--color-danger` | `#9B3A3A` | Errors, rejected/cancelled status, out-of-stock |
| `--color-success` | `#2F5D46` | Collected/verified positive states |

## Typography
- **Display / Headings:** `Cormorant Garamond` (fallback: `Playfair Display`, Georgia, serif)
- **Body / UI:** `Inter` (fallback: system sans-serif)
- **Currency:** `INR (₹)`, formatted without trailing `.00` on whole amounts (e.g., `₹3,450`)
