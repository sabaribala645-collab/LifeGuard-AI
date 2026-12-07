import Link from "next/link";
import { ShieldCheck } from "lucide-react";
export function Brand() {
  return (
    <Link className="lg-brand" href="/" aria-label="LifeGuard AI home">
      <span className="lg-brand-icon">
        <ShieldCheck size={23} strokeWidth={2} />
      </span>
      <span>
        LifeGuard <b>AI</b>
      </span>
    </Link>
  );
}
