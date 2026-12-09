import { socialLinks } from "@/data/contacts";
export function CustomFooter() {
  const year = new Date().getFullYear();
  return <footer className="footer"><div className="container">
    <ul className="social-icons">{socialLinks.map(({href, icon, label}) => <li key={href}><a href={href} aria-label={label} {...(href.startsWith("https:") ? { target: "_blank", rel: "noopener noreferrer" } : {})}><i className={icon} aria-hidden="true" /></a></li>)}</ul>
    <p className="copyright">© 2017{year > 2017 ? `-${year}` : ""} Glebov Anton. All Rights Reserved</p>
  </div></footer>;
}
