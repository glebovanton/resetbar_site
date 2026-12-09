import { phone } from "@/data/contacts";
export function CallUsButton() {
  return <a href={`tel:${phone}`} className="standard-button button-shadow-anim call-us"><i className="fa-brands fa-viber" aria-hidden="true" /><i className="fa-solid fa-mobile-screen-button" aria-hidden="true" />{phone}</a>;
}
