"use client";

import { memo } from "react";
import Icon from "../../cards/Icon";
import type { GroupsViewProps } from "./Groups.types";

function GroupsView({ title, items, headingId, className = "" }: GroupsViewProps) {
  return (
    <section
      data-figma-node="22085-860411"
      aria-labelledby={headingId}
      className={`page-container section-space heading-gap flex flex-col items-center max-lg:px-0 ${className}`.trim()}
    >
        <h2
          id={headingId}
          className="w-full px-[var(--space-500)] text-center font-bricolage-grotesque text-medium-heading text-[var(--color-content-default-primary)] md:text-large-heading lg:text-xx-large-heading"
        >
          {title}
        </h2>
        <div className="grid w-full md:max-w-[640px] md:grid-cols-2 lg:max-w-none lg:grid-cols-4">
          {items.map((item, index) => (
            <Icon
              key={`${item.title}-${index}`}
              icon={item.icon}
              title={item.title}
              description={item.description}
              interactive={false}
            />
          ))}
        </div>
    </section>
  );
}

GroupsView.displayName = "GroupsView";

export default memo(GroupsView);
