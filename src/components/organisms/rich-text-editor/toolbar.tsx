"use client";

import React from "react";

/** Renders the toolbar button component. */
export const ToolbarButton = ({
  onClick,
  active,
  title,
  children,
  disabled,
}: {
  onClick: () => void;
  active?: boolean;
  title: string;
  children: React.ReactNode;
  disabled?: boolean;
}) => (
  <button
    type="button"
    onMouseDown={(e) => {
      e.preventDefault();
      onClick();
    }}
    title={title}
    disabled={disabled}
    className={`tiptap-btn${active ? "is-active" : ""}${disabled ? "is-disabled" : ""}`}
  >
    {children}
  </button>
);

/** Renders the sep component. */
export const Sep = () => <span className="tiptap-sep" />;
