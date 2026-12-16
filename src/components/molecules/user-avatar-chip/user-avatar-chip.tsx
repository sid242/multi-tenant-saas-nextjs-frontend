import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Typography } from "@/components/ui/typography";
import { initials } from "@/lib/format";
import { resolveStorageUrl } from "@/lib/storage";

export function UserAvatarChip({
  name,
  email,
  avatarUrl,
}: {
  name: string;
  email?: string | null;
  avatarUrl?: string | null;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Avatar>
        {avatarUrl && <AvatarImage src={resolveStorageUrl(avatarUrl)} alt="" />}
        <AvatarFallback>{initials(name)}</AvatarFallback>
      </Avatar>
      <div className="min-w-0">
        <Typography variant="small" as="p" className="truncate leading-normal whitespace-nowrap">
          {name}
        </Typography>
        {email && (
          <Typography variant="help" className="truncate whitespace-nowrap">
            {email}
          </Typography>
        )}
      </div>
    </div>
  );
}
