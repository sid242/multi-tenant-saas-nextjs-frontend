import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
        <p className="truncate text-sm font-medium">{name}</p>
        {email && <p className="text-muted-foreground truncate text-xs">{email}</p>}
      </div>
    </div>
  );
}
