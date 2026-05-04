import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatAbsolute } from "../../utils/formatDate";

/**
 * Vertical milestone timeline for order detail.
 * Only renders if at least one milestone has a title/name.
 * Shows "Completed: <date>", "Target: <date>", or "Pending" clearly.
 */
export default function MilestoneTimeline({ milestones = [] }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  // Only render if there's at least one milestone with a title/name
  const validMilestones = milestones.filter((m) => m?.name);
  if (!validMilestones.length) return null;

  return (
    <View style={styles.container}>
      {validMilestones.map((milestone, index) => {
        const isCompleted = milestone.status === "completed";
        const isLast = index === validMilestones.length - 1;

        // Build a clear date label
        let dateLabel = null;
        if (isCompleted && milestone.completedAt) {
          dateLabel = `Completed: ${formatAbsolute(milestone.completedAt)}`;
        } else if (!isCompleted && milestone.dueDate) {
          dateLabel = `Target: ${formatAbsolute(milestone.dueDate)}`;
        } else if (!isCompleted) {
          dateLabel = "Pending";
        }

        return (
          <View key={milestone._id || index} style={styles.item}>
            {/* Connector line */}
            <View style={styles.leftCol}>
              <View
                style={[
                  styles.dot,
                  isCompleted ? styles.dotCompleted : styles.dotPending,
                ]}
              >
                {isCompleted ? (
                  <Ionicons name="checkmark" size={12} color="#fff" />
                ) : (
                  <View style={styles.dotInner} />
                )}
              </View>
              {!isLast && <View style={styles.connector} />}
            </View>

            {/* Content */}
            <View style={[styles.content, !isLast && styles.contentSpaced]}>
              <Text style={styles.title}>{milestone.name}</Text>
              {milestone.description ? (
                <Text style={styles.description}>{milestone.description}</Text>
              ) : null}
              {dateLabel ? (
                <Text
                  style={[
                    styles.date,
                    dateLabel === "Pending" && styles.datePending,
                  ]}
                >
                  {dateLabel}
                </Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      paddingLeft: 4,
    },
    item: {
      flexDirection: "row",
      minHeight: 60,
    },
    leftCol: {
      alignItems: "center",
      width: 32,
    },
    dot: {
      width: 24,
      height: 24,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      zIndex: 1,
    },
    dotCompleted: {
      backgroundColor: colors.success.text,
    },
    dotPending: {
      backgroundColor: colors.backgroundAlt,
      borderWidth: 2,
      borderColor: colors.border,
    },
    dotInner: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.textPlaceholder,
    },
    connector: {
      width: 2,
      flex: 1,
      backgroundColor: colors.border,
      marginTop: 2,
    },
    content: {
      flex: 1,
      paddingLeft: 12,
    },
    contentSpaced: {
      paddingBottom: 20,
    },
    title: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 2,
    },
    description: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textBody,
      marginBottom: 4,
    },
    date: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
    datePending: {
      color: colors.textPlaceholder,
      fontStyle: "italic",
    },
  });
