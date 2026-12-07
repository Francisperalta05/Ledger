import { ReactElement } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';
import { formatDayLabel, formatTime } from '../../domain/dates';
import { AppError } from '../../domain/errors';
import { Currency, Transaction } from '../../domain/types';
import { colors, radii } from '../../theme';
import { Button, Skeleton, Spinner } from '../atoms';
import { ErrorState, TransactionRow } from '../molecules';
import { TransactionRowsSkeleton } from './TransactionRowsSkeleton';

interface Props {
  transactions?: Transaction[];
  currency: Currency;
  loading: boolean;
  loadingMore: boolean;
  error: AppError | null;
  hasNextPage: boolean;
  onLoadMore: () => void;
  onRetry: () => void;
  emptyState: ReactElement;
}

interface Section {
  title: string;
  data: Transaction[];
}

export function groupByDay(transactions: Transaction[], now = new Date()): Section[] {
  const sections: Section[] = [];
  for (const transaction of transactions) {
    const title = formatDayLabel(new Date(transaction.createdAt), now);
    const last = sections[sections.length - 1];
    if (last?.title === title) last.data.push(transaction);
    else sections.push({ title, data: [transaction] });
  }
  return sections;
}

export function TransactionList({
  transactions,
  currency,
  loading,
  loadingMore,
  error,
  hasNextPage,
  onLoadMore,
  onRetry,
  emptyState,
}: Props) {
  if (loading) {
    return (
      <View style={styles.content}>
        <View style={styles.skeletonLabel}>
          <Skeleton width={120} height={12} />
        </View>
        <TransactionRowsSkeleton />
        <LoadingMore />
      </View>
    );
  }
  if (error) return <ErrorState title="No pudimos cargar los movimientos" onRetry={onRetry} />;
  if (!transactions?.length) return emptyState;

  return (
    <SectionList
      sections={groupByDay(transactions)}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.content}
      stickySectionHeadersEnabled={false}
      renderSectionHeader={({ section }) => (
        <Text style={styles.sectionTitle}>{section.title}</Text>
      )}
      renderItem={({ item, index, section }) => {
        const first = index === 0;
        const last = index === section.data.length - 1;
        return (
          <View style={[styles.groupItem, first && styles.groupFirst, last && styles.groupLast]}>
            <TransactionRow
              transaction={item}
              currency={currency}
              dateLabel={formatTime(new Date(item.createdAt))}
              divider={!last}
            />
          </View>
        );
      }}
      ListFooterComponent={
        loadingMore ? (
          <LoadingMore />
        ) : hasNextPage ? (
          <View style={styles.footer}>
            <Button label="Cargar más" variant="secondary" onPress={onLoadMore} />
          </View>
        ) : (
          <View style={styles.footer} />
        )
      }
    />
  );
}

function LoadingMore() {
  return (
    <View style={styles.loadingMore}>
      <Spinner size={18} />
      <Text style={styles.loadingText}>Cargando movimientos…</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 16 },
  sectionTitle: {
    paddingTop: 16,
    paddingBottom: 8,
    paddingHorizontal: 4,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  groupItem: {
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
    backgroundColor: colors.surface,
  },
  groupFirst: { borderTopWidth: 1, borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg },
  groupLast: {
    borderBottomWidth: 1,
    borderBottomLeftRadius: radii.lg,
    borderBottomRightRadius: radii.lg,
  },
  skeletonLabel: { paddingTop: 20, paddingBottom: 12, paddingHorizontal: 4 },
  footer: { paddingVertical: 16 },
  loadingMore: {
    paddingVertical: 20,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 10,
  },
  loadingText: { fontSize: 14, color: colors.textSecondary },
});
