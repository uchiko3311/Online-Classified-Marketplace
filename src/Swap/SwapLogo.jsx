import React from "react";

export default function SwapLogo({ compact = false, className = "" }) {
  return (
    <a className={`swap-logo ${compact ? "swap-logo--compact" : ""} ${className}`} href="/swap" aria-label="Swap.ge home">
      <span className="swap-logo__s">S</span><span className="swap-logo__w">w</span><span className="swap-logo__a">a</span><span className="swap-logo__p">p</span><span className="swap-logo__dot">.</span><span className="swap-logo__g">g</span><span className="swap-logo__e">e</span>
    </a>
  );
}
