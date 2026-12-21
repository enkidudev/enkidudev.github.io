// One source of truth for the site map: header, section tabs, footer and the ⌘K palette.
export const sections = [
  {
    label: "Work", href: "/projects/",
    pages: [
      { label: "Projects", href: "/projects/" },
      { label: "Open source", href: "/github/" },
    ],
  },
  {
    label: "Writing", href: "/writeups/",
    pages: [
      { label: "Writeups", href: "/writeups/" },
      { label: "Research", href: "/research/" },
      { label: "Blog", href: "/blog/" },
      { label: "Field Manual", href: "/field-manual/" },
    ],
  },
  {
    label: "About", href: "/about/",
    pages: [
      { label: "About", href: "/about/" },
      { label: "Credentials", href: "/credentials/" },
      { label: "Certifications", href: "/certifications/" },
      { label: "Achievements", href: "/achievements/" },
      { label: "Skills", href: "/skills/" },
    ],
  },
  { label: "Contact", href: "/contact/", pages: [] },
];

export function sectionFor(path: string) {
  return sections.find(({ href, pages }) =>
    path === href || path.startsWith(href) || pages.some((page) => path === page.href || path.startsWith(page.href)));
}
