# Design System Master File

> **LOGIC:** When building a specific page, first check `design-system/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** DaZhao Editor (Medical)
**Generated:** 2026-01-26
**Category:** Healthcare / SaaS
**Style:** Clean, Professional, Trustworthy, Modern

---

## Global Rules

### Color Palette

| Role | Hex | CSS Variable | Usage |
| :--- | :--- | :--- | :--- |
| Primary | `#0891B2` | `--color-primary` | Brand color, Links, Headings |
| Primary Dark | `#0E7490` | `--color-primary-dark` | Hover states |
| Secondary | `#22D3EE` | `--color-secondary` | Accents, Highlights |
| CTA (Success) | `#059669` | `--color-cta` | Primary Actions (Save, Submit) |
| CTA Hover | `#047857` | `--color-cta-hover` | |
| Warning | `#F59E0B` | `--color-warning` | Alerts |
| Error | `#EF4444` | `--color-error` | Errors, Destructive actions |
| Background | `#F8FAFC` | `--color-background` | App background (Slate-50) |
| Surface | `#FFFFFF` | `--color-surface` | Cards, Sidebar, Panels |
| Text Main | `#164E63` | `--color-text` | Cyan-900 (Deep Navy) |
| Text Muted | `#64748B` | `--color-text-muted` | Slate-500 |
| Border | `#E2E8F0` | `--color-border` | Slate-200 |

### Typography

- **Heading Font:** "Noto Sans SC", system-ui, sans-serif
- **Body Font:** "Noto Sans SC", system-ui, sans-serif
- **Mood:** Professional, Legible, Clean
- **Weights:** 300 (Light), 400 (Regular), 500 (Medium), 700 (Bold)

### Spacing & Radius

| Token | Value | Usage |
| :--- | :--- | :--- |
| `--space-xs` | `4px` | |
| `--space-sm` | `8px` | |
| `--space-md` | `16px` | |
| `--space-lg` | `24px` | |
| `--radius-sm` | `6px` | Buttons, Inputs |
| `--radius-md` | `12px` | Cards |
| `--radius-lg` | `16px` | Modals |

### Shadows

| Token | Value |
| :--- | :--- |
| `--shadow-sm` | `0 1px 2px rgba(0, 0, 0, 0.05)` |
| `--shadow-md` | `0 4px 6px -1px rgba(0, 0, 0, 0.1)` |
| `--shadow-lg` | `0 10px 15px -3px rgba(0, 0, 0, 0.1)` |

---

## Component Specs

### Buttons

```css
.btn-primary {
  background: var(--color-cta);
  color: white;
  padding: 10px 20px;
  border-radius: var(--radius-sm);
  font-weight: 500;
  border: none;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  transition: background 0.2s;
}

.btn-primary:hover {
  background: var(--color-cta-hover);
}

.btn-secondary {
  background: white;
  color: var(--color-primary);
  border: 1px solid var(--color-border);
  padding: 10px 20px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: all 0.2s;
}

.btn-secondary:hover {
  border-color: var(--color-primary);
  background: var(--color-background);
}
```

### Layout

- **Sidebar:** Fixed width (240px), Surface color, right border.
- **Top Bar:** Fixed height (60px), Surface color, bottom border, flex layout.
- **Content Area:** Flex-1, padding 20px 40px, max-width 1200px centered (optional).

### Interactions

- **Hover:** Subtle background change or lift (transform translateY).
- **Transitions:** `all 0.2s ease`.
- **Cursor:** `cursor: pointer` on all interactive elements.

---

## Pre-Delivery Checklist

- [ ] Use SVG Icons (no emojis)
- [ ] Consistent Spacing (multiples of 4px)
- [ ] Responsive Design (if applicable)
- [ ] Accessibility (Contrast, Labels)
