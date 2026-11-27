import { format, formatDistanceToNowStrict, isValid, parseISO } from 'date-fns';

const parse = (iso: string) => {
  const d = parseISO(iso);
  return isValid(d) ? d : null;
};

export function formatMemberSince(iso: string): string {
  const d = parse(iso);
  return d ? `Member since ${format(d, 'MMMM yyyy')}` : '';
}

export function formatRelative(iso: string): string {
  const d = parse(iso);
  return d ? formatDistanceToNowStrict(d, { addSuffix: true }) : '';
}
