import Link from "next/link";
import { isDue, relativeDay } from "@/lib/format";
import { masteryLabel } from "@/lib/review";
import { plainPreview } from "@/lib/text";
import type { QuestionDTO } from "@/lib/types";
import MasteryRing from "./MasteryRing";
import Stars from "./Stars";
import SubjectBadge from "./SubjectBadge";

export default function QuestionCard({
  question,
  showDue = true,
}: {
  question: QuestionDTO;
  showDue?: boolean;
}) {
  const due = isDue(question.nextReviewAt);
  const tags = question.tags.slice(0, 2);
  const rest = question.tags.length - tags.length;

  return (
    <Link
      href={`/questions/detail/?id=${question.id}`}
      className="card block p-4 transition active:scale-[0.995]"
    >
      <div className="flex items-center gap-2">
        <SubjectBadge subject={question.subject} size="sm" />
        <Stars value={question.difficulty} />
        {showDue ? (
          <span
            className={`ml-auto rounded-full px-2 py-1 text-[10.5px] font-medium ${
              due ? "bg-clay-soft text-clay" : "bg-paper-deep text-muted"
            }`}
          >
            {due ? "今日复习" : `${relativeDay(question.nextReviewAt)}复习`}
          </span>
        ) : null}
      </div>

      <div className="mt-2.5 flex items-start gap-3">
        <p className="line-clamp-2 min-w-0 flex-1 text-[15px] leading-[1.65] text-ink">
          {plainPreview(question.stem)}
        </p>
        {question.imageData ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={question.imageData}
            alt="题目配图"
            className="h-[54px] w-[54px] shrink-0 rounded-xl border border-line object-cover"
          />
        ) : null}
      </div>

      <div className="mt-3 flex items-center gap-1.5">
        {tags.map((tag) => (
          <span
            key={tag}
            className="rounded-full bg-paper-deep px-2 py-[3px] text-[10.5px] text-ink-soft"
          >
            {tag}
          </span>
        ))}
        {rest > 0 ? (
          <span className="text-[10.5px] text-muted">+{rest}</span>
        ) : null}
        <div className="ml-auto flex items-center gap-1.5">
          <MasteryRing value={question.mastery} size={30} stroke={3} />
          <span className="text-[10.5px] text-muted">
            {masteryLabel(question.mastery)}
          </span>
        </div>
      </div>
    </Link>
  );
}
