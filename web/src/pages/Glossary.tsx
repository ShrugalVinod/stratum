import { PageHead } from "../components/PageHead";
import { glossary } from "../content/judges";

/** A link target per term: its first word, or the whole term when an earlier one already uses that word. */
const first = (t: string) => t.split(" ")[0].toLowerCase();
const slug = (t: string, i: number) => (glossary.findIndex(([x]) => first(x) === first(t)) === i ? first(t) : t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-$/, ""));

/** /glossary — the terms a non-scientist meets on this site, in plain words. */
export function Glossary() {
  return (
    <div class="page">
      <PageHead
        label="Glossary"
        note={`${glossary.length} terms`}
        lines={["The words,", "in plain English."]}
        lede="The science words on this site, explained for someone who has never studied the atmosphere."
      />
      <div class="wrap">
        <dl class="j-gloss rv rv-fade">
          {glossary.map(([t, d], i) => (
            <>
              <dt id={slug(t, i)}>{t}</dt>
              <dd>{d}</dd>
            </>
          ))}
        </dl>
      </div>
      <div class="spacer" />
    </div>
  );
}
