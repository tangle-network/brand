"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import * as React from "react";
import { cn } from "../lib/utils";
import { Heading } from "./heading";

/** The product's own router link, such as `<Link to="/settings/security"/>`. The component fills it. */
type LinkElement = React.ReactElement<{
  className?: string;
  children?: React.ReactNode;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
}>;

export interface SettingsPageProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  title: string;
  /** One short line under the title, such as whose settings these are. Leave it out when the title says enough. */
  description?: React.ReactNode;
  /** On a page under the first one: the link back to it. */
  back?: LinkElement;
  /** What the way back is called: the title of the page it opens. */
  backLabel?: string;
  /** `SettingsPanel` and `SettingsSection` blocks, one under the other. */
  children?: React.ReactNode;
}

/**
 * The settings frame: one centred column on the page's own plane, a title, and one soft panel for each subject.
 * The first page holds what people change most and a {@link SettingsLink} to everything else, and each page under it
 * starts with the way back. A `SettingsSection` inside is a panel too, with its rows flush to the panel's edge and
 * each control under its label.
 */
export const SettingsPage = React.forwardRef<HTMLDivElement, SettingsPageProps>(
  ({ title, description, back, backLabel = "Settings", className, children, ...props }, ref) => (
    <div ref={ref} className={cn("tangle-settings-page", className)} {...props}>
      <div className="tangle-settings-column">
        {back && React.cloneElement(back, { className: cn("tangle-settings-back", back.props.className) },
          <><ArrowLeft aria-hidden="true" size={16}/>{backLabel}</>)}
        <header className="tangle-settings-heading">
          <Heading variant="page" presentation="operational">{title}</Heading>
          {description != null && <p>{description}</p>}
        </header>
        {children}
      </div>
    </div>
  ),
);
SettingsPage.displayName = "SettingsPage";

export interface SettingsPanelProps {
  id?: string;
  /** Leave it out over a list of {@link SettingsLink}: each link says what it opens. */
  title?: string;
  children?: React.ReactNode;
}

/** One subject of a settings page that is not made of rows, such as a list of {@link SettingsLink}. */
export function SettingsPanel({ id, title, children }: SettingsPanelProps) {
  const own = React.useId();
  const titleId = id ? `${id}-title` : own;
  return (
    <section id={id} aria-labelledby={title ? titleId : undefined} className="tangle-settings-panel">
      {title && <h2 id={titleId}>{title}</h2>}
      {children}
    </section>
  );
}

export interface SettingsLinkProps {
  link: LinkElement;
  /** The title of the page it opens. It alone names the link. */
  label: string;
  /** What is on that page, or what is set there now. */
  detail?: React.ReactNode;
}

/** A row that opens another settings page. */
export function SettingsLink({ link, label, detail }: SettingsLinkProps) {
  const id = React.useId();
  return React.cloneElement(link, {
    className: cn("tangle-settings-link", link.props.className),
    "aria-labelledby": `${id}-label`,
    "aria-describedby": detail == null ? undefined : `${id}-detail`,
  }, <>
    <span>
      <strong id={`${id}-label`}>{label}</strong>
      {detail != null && <small id={`${id}-detail`}>{detail}</small>}
    </span>
    <ArrowRight aria-hidden="true" size={18}/>
  </>);
}
