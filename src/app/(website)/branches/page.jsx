import Link from "next/link";

export const metadata = {
  title: "Branches | United Insurance",
  description: "Browse United Insurance branch locations and contact details.",
};

const branches = [
  ["Kochi Central", "MG Road, Ernakulam", "+91 00000 00001"],
  ["Thiruvananthapuram", "Statue Junction, Thiruvananthapuram", "+91 00000 00002"],
  ["Kozhikode", "Mavoor Road, Kozhikode", "+91 00000 00003"],
  ["Thrissur", "Round South, Thrissur", "+91 00000 00004"],
  ["Kottayam", "Collectorate Road, Kottayam", "+91 00000 00005"],
  ["Kannur", "Fort Road, Kannur", "+91 00000 00006"],
  ["Alappuzha", "Town Centre, Alappuzha", "+91 00000 00007"],
  ["Palakkad", "College Road, Palakkad", "+91 00000 00008"],
];

export default function BranchesPage() {
  return (
    <main className="branch-list-page">
      <header className="branch-list-heading">
        <span className="eyebrow">UNITED INSURANCE · LOCATIONS</span>
        <h1>Find a <em>branch near you.</em></h1>
        <p>Sample branch listings for layout preview. Replace these details with confirmed locations and contact information.</p>
      </header>
      <div className="branch-list-grid">
        {branches.map(([name, address, phone], i) => (
          <article className="branch-list-card" key={name}>
            <span className="branch-list-number">0{i + 1}</span>
            <span className="material-symbols-outlined" aria-hidden="true">location_on</span>
            <h2>{name}</h2>
            <p>{address}</p>
            <a href={`tel:${phone.replaceAll(" ", "")}`}>{phone}</a>
          </article>
        ))}
      </div>
      <Link className="button-primary" href="/contact">Contact our team</Link>
    </main>
  );
}

