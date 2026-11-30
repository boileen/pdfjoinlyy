# PDFJoinly Design System

**Project:** PDFJoinly — Client-Side PDF Merger & Splitter  
**Document status:** Implementation reference  
**Source:** `stitch_pdfjoinly_saas_interface.zip` → `pdfjoinly/DESIGN.md`  
**Note:** The Stitch design tokens are the single source of truth for colour and typography.

---

## 1. Brand & style

PDFJoinly establishes a **high-precision, privacy-first utility aesthetic** for local-first browser operations. The interface combines:

- **Utilitarian discipline:** every layout element directly supports file manipulation, sequence verification, or privacy reassurance. No decorative flourishes.
- **Privacy as physical presence:** privacy guarantees (client-side processing, zero server transmission) are manifested visually through crisp status indicators, dedicated security badges, and unyielding micro-surfaces.
- **Tactile precision:** interactive boundaries use exact 1px structural strokes, sharp micro-focus rings, and restrained elevation tiers to create an instrument-grade workstation feel.

### Visual inspiration
- **Linear:** disciplined density and mechanical micro-details.
- **Single-purpose web tools:** frictionless clarity.

### Positioning
The visual language is deliberately distinct from sibling tools in the portfolio:
- CleanAIMetadata → Royal Blue
- ClearHEIC → Cobalt / Indigo
- **PDFJoinly → Crimson / Signal Red**

---

## 2. Color palette

The palette uses Stitch's lavender-tinted canvas with an authoritative crimson brand accent. Semantic green accents denote verified browser privacy states and completed export sequences.

### Design tokens

| Role | Token | Value | Usage |
|---|---|---|---|
| Canvas base | `canvas` | `#FAF8FF` | Lavender canvas behind all work surfaces |
| Surface | `surface` | `#FFFFFF` | Pure white interactive cards, panels, dropped-file trays |
| Surface low | `surface-low` | `#F2F3FF` | Navigation pills, inactive fills |
| Surface container | `surface-container` | `#EAEDFF` | Badges, soft containers |
| Surface high | `surface-high` | `#E2E7FF` | Raised neutral surfaces |
| Surface highest | `surface-highest` | `#DAE2FD` | Strongest neutral fill |
| Structural stroke | `border` | `#E2E8F0` | Precise 1px borders defining cards and separators |
| Brand primary | `primary` | `#B70011` | Brand crimson: text accents, hover states, focus rings |
| Primary container | `primary-container` | `#DC2626` | Primary buttons and selection indicators |
| Primary fixed | `primary-fixed` | `#FFDAD6` | Dropzone tint and soft brand fills |
| Primary tint | `primary-tint` | `#FFF6F5` | Active surface tint |
| Heading | `heading` | `#131B2E` | High-priority typography and active file names |
| Body | `body` | `#5C403C` | Metadata, helper text, secondary controls |
| Outline | `outline` | `#916F6B` | Muted structural outlines |
| Verification green | `verified` | `#10B981` | Privacy badges and completed operations |
| Verification tint | `verified-tint` | `#ECFDF5` | Verification container fills |
| Inverse surface | `inverse-surface` | `#283044` | Dark inverted sections |
| Error | `error` | `#BA1A1A` | Error states and destructive text |

> **Note:** These Stitch values replace the earlier PRD slate/red values. `src/index.css` mirrors this table and is the implementation source of truth for Tailwind tokens.

---

## 3. Typography

Typography balances geometric modernity with technical data precision.

| Scale | Font family | Size | Weight | Line height | Letter spacing | Use |
|---|---|---|---|---|---|---|
| Display LG | Plus Jakarta Sans | 40px | 800 | 48px | -0.03em | Brand lockup, landing `<h1>` |
| Display LG mobile | Plus Jakarta Sans | 28px | 800 | 34px | -0.025em | Mobile brand lockup |
| Headline LG | Plus Jakarta Sans | 28px | 700 | 36px | -0.02em | Tool section headings |
| Headline MD | Plus Jakarta Sans | 20px | 700 | 28px | -0.015em | Card titles |
| Headline SM | Plus Jakarta Sans | 16px | 600 | 24px | -0.01em | Section sub-heads |
| Body LG | Plus Jakarta Sans | 16px | 400 | 24px | 0 | Body copy |
| Body MD | Plus Jakarta Sans | 14px | 400 | 20px | 0 | Helper text |
| Body SM | Plus Jakarta Sans | 12px | 500 | 16px | 0 | Captions, small metadata |
| Label code MD | JetBrains Mono | 13px | 500 | 18px | -0.01em | Page counts, file sizes, extensions |
| Label code SM | JetBrains Mono | 11px | 500 | 14px | 0 | Timestamps, badges, micro-data |

### Usage standards
- Display titles use tight negative tracking (`-0.03em`) to anchor landing sequences and tool headers.
- Form controls, tooltips, drag targets, and primary buttons use standard Plus Jakarta Sans weights.
- **All dynamic data tokens** (e.g., `4.8 MB`, `p. 14-28`, `CRC-32: verified`, `3 files queued`) must render in JetBrains Mono (`label-code-md` or `label-code-sm`) to prevent numerical layout shifting during drag-and-drop operations.

---

## 4. Layout & spacing

The layout is built around a centralized, fixed-max workspace structure capped at **1120px on desktop**, resting inside an expansive alabaster field. A predictable **8pt structural rhythm** standardizes spacing between queue slots, tool headers, and contextual action trays.

### Spacing scale

| Token | Value | Use |
|---|---|---|
| `space-xs` | 0.25rem | Button labels, badge padding, thumbnail pagination indices |
| `space-sm` | 0.5rem | Internal component packing |
| `space-md` | 1rem | Item-to-item gaps in queues |
| `space-lg` | 1.5rem | Major visual transitions |
| `space-xl` | 2rem | Hero, drop zone, control bar separation |
| `space-2xl` | 3rem | Largest visual transitions |
| `gutter` | 1rem | Standard grid gutter |
| `gutter-desktop` | 1.5rem | Desktop grid gutter |
| `margin` | 1rem | Default margin |
| `margin-tablet` | 1.5rem | Tablet margin |
| `margin-desktop` | 2.5rem | Desktop centered workspace margin |

### Grid & responsive rules

| Breakpoint | Behavior |
|---|---|
| **Desktop (≥1024px)** | Centered workspace canvas bounded by `margin-desktop` (40px) with 12-column sub-grids for batch thumbnail arrangements and 24px gutters |
| **Tablet (768px–1023px)** | Fluid workspace collapsing side inspection rails into bottom drawers; 16px margins and gutters |
| **Mobile (<768px)** | Single-column stacked stream. File preview tiles convert into high-density vertical list rows with touch-optimized grip handles |

---

## 5. Elevation & depth

Visual hierarchy uses crisp, mechanical elevation driven primarily by 1px slate boundaries and disciplined ambient diffusion. **Glassmorphism and aggressive multi-tier shadow stacks are intentionally avoided** to sustain a utility-tool feel.

| Level | Name | Style |
|---|---|---|
| Level 0 | Canvas | Flat `#F8FAFC` base field |
| Level 1 | Resting surface | `#FFFFFF` cards, file tiles, panels bounded by crisp 1px `#E2E8F0` border + delicate resting shadow `0 1px 2px 0 rgba(15, 23, 42, 0.05)` |
| Level 2 | Hover & active control | Hovered file cards, active filter toggles, dropdown menus: 1px `#CBD5E1` border + `0 4px 6px -1px rgba(15, 23, 42, 0.07), 0 2px 4px -2px rgba(15, 23, 42, 0.05)` |
| Level 3 | Dragged elements & overlays | Actively dragged PDF pages and modal dialogues: 1px `#DC2626` border (or `#94A3B8`) + `0 12px 24px -4px rgba(15, 23, 42, 0.12), 0 4px 6px -2px rgba(15, 23, 42, 0.04)` |

---

## 6. Shapes

The interface balances functional geometric rigor with contemporary warmth by anchoring on roundedness level 2.

| Level | Radius | Use |
|---|---|---|
| Base components | 0.5rem (8px) | Standard buttons, single-line input fields, menu dropdown items, tooltips |
| Intermediate surfaces | `rounded-lg` / 1rem (16px) | File thumbnail cards, utility toolbars, drop-slot placeholders |
| Container surfaces | `rounded-xl` / 1.5rem (24px) | Primary drop-zone workspace containers, modal panels, segmented utility headers |
| Pills | `rounded-full` | Privacy assurance chips, page indicator tags, status indicators, micro drag handles |

---

## 7. Components

### 7.1 Buttons

**Primary**
- Solid `#DC2626` background, `#FFFFFF` text, font weight 600, 0.5rem radius
- Micro-inset highlight: `inset 0 1px 0 rgba(255, 255, 255, 0.2)`
- Hover: `#B91C1C`
- Focus: 2px offset with 2px crimson outline

**Secondary / Ghost**
- `#FFFFFF` background, 1px `#E2E8F0` border, `#0F172A` text
- Hover: `#F8FAFC` background with `#CBD5E1` border

**Destructive / Remove**
- `#FEF2F2` background, `#DC2626` text
- Hover: `#FEE2E2`

### 7.2 Privacy badges & status chips

**Client-Side Verified Pill**
- `#ECFDF5` background, 1px `#A7F3D0` perimeter stroke, `#10B981` text
- 0.25rem inner dot or lock icon
- Font: JetBrains Mono (11px, 500 weight)

**File Metadata Tag**
- `#F1F5F9` background, `#475569` text
- JetBrains Mono font
- 4px border radius

### 7.3 PDF workspace cards & thumbnail slots

**Resting**
- Pure white card, 16px roundedness, 1px `#E2E8F0` border, 12px inner padding
- Includes rendered canvas preview, page number badge floating top-left, quick-action menu top-right

**Drop Zone Target**
- Dashed 2px `#CBD5E1` border on `#F8FAFC` background
- When actively hovered by a drag payload: solid 2px `#DC2626` with soft `#FEF2F2` background tint

### 7.4 Inputs & page range selectors

- Background `#FFFFFF`, 1px `#E2E8F0` border, 8px radius
- Active focus switches border to `#DC2626` with 3px outer ring tint (`rgba(220, 38, 38, 0.12)`)
- Monospace numerals for custom page split specifications (e.g., `1-4, 8, 11-13`)

### 7.5 Action rails & dock

- Sticky floating bottom bar housing the primary commit trigger ("Merge PDFs" or "Split into 3 Files")
- `#FFFFFF` background, 16px radius, subtle Level 3 shadow, 1px `#E2E8F0` edge
- Keeps mission-critical commands reachable regardless of list height

---

## 8. Page layout structure

1. **Sticky top navigation bar** — PDFJoinly lockup ("LOCAL DOCUMENT ENGINE"), 2 primary tool route tabs (Merge PDF, Split PDF), and "100% On-Device · Zero Uploads" trust badge.
2. **Centered above-the-fold Hero** — `<h1>`, subtitle, and quick trust bullets.
3. **Primary Interactive Workspace Card** — Merge/Split mode switcher, Dropzone, File Queue / Page Preview Grid, and sticky Action Footer.
4. **Below-the-fold SEO Pyramid** — 4-Step "How It Works" strip, 6-Card Privacy & Speed Bento Grid, Competitor Comparison Table, and FAQ Accordion.

---

## 9. Implementation notes

- All colors must be defined as CSS custom properties / Tailwind tokens in `src/styles/tokens.css` so the single source of truth is enforced across the PRD and mockups.
- Numeric layout tokens (page counts, file sizes, page ranges) must use JetBrains Mono to avoid layout shift during drag-and-drop reordering.
- Elevation must use 1px borders first; shadows are secondary and restrained.

---

*End of design document.*