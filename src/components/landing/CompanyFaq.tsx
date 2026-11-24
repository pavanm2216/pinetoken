import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";

const questions = [
  {
    question: "What technology services can I discuss with PineXtoken Labs?",
    answer:
      "You can enquire about software development, web and application development, digital transformation, and enterprise technology solutions.",
  },
  {
    question: "Is Pinex Token HRMS the only solution?",
    answer:
      "Pinex Token HRMS is one product. PineXtoken Labs also works across software, applications, and digital business workflows.",
  },
  {
    question: "How do I start a business enquiry?",
    answer:
      "Share your requirement through the contact page. The form prepares an email draft for you to review and send.",
  },
];

export function CompanyFaq() {
  return (
    <section className="labs-section labs-faq">
      <div className="labs-container labs-faq-layout">
        <div className="labs-faq-heading labs-reveal">
          <p className="labs-eyebrow">Frequently asked questions</p>
          <h2>Useful details before you get in touch.</h2>
          <Link to="/contact" className="labs-text-link">
            Talk to our team <ArrowUpRight aria-hidden="true" size={15} />
          </Link>
        </div>
        <div className="labs-faq-list">
          {questions.map(({ question, answer }) => (
            <details className="labs-faq-item labs-reveal" key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
