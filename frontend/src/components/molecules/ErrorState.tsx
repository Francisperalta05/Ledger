import { EmptyState } from './EmptyState';

interface Props {
  title: string;
  description?: string;
  onRetry: () => void;
}

export function ErrorState({
  title,
  description = 'Revisa tu conexión e inténtalo de nuevo.',
  onRetry,
}: Props) {
  return (
    <EmptyState
      icon="!"
      tone="error"
      title={title}
      description={description}
      action={{ label: 'Reintentar', onPress: onRetry, variant: 'secondary' }}
    />
  );
}
