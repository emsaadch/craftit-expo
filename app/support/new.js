import React from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TextInput,
} from "react-native";
import { useRouter } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import ScreenHeader from "../../components/common/ScreenHeader";
import Input from "../../components/ui/Input";
import { PrimaryButton } from "../../components/ui/Button";
import { showToast } from "../../components/ui/Toast";
import { useCreateSupportTicket } from "../../hooks/useSupport";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const CATEGORIES = [
  "Order Issue",
  "Payment",
  "Account",
  "Product Quality",
  "Technical",
  "Other",
];

const schema = z.object({
  subject: z.string().min(5, "Subject must be at least 5 characters"),
  description: z
    .string()
    .min(20, "Please provide more detail (min. 20 characters)"),
  category: z.string().min(1, "Select a category"),
});

export default function NewSupportTicketScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const { mutate: createTicket, isPending } = useCreateSupportTicket();
  const [selectedCategory, setSelectedCategory] = React.useState("");

  const {
    control,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { subject: "", description: "", category: "" },
  });

  const onSubmit = (data) => {
    createTicket(data, {
      onSuccess: (ticket) => {
        showToast("Support ticket created!", "success");
        router.replace(`/support/${ticket._id || ""}`);
      },
      onError: () => showToast("Failed to create ticket.", "error"),
    });
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="New Support Ticket" showBack />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <Controller
            control={control}
            name="subject"
            render={({ field: { onChange, value, onBlur } }) => (
              <Input
                label="Subject"
                placeholder="Brief summary of your issue"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.subject?.message}
              />
            )}
          />

          <Text style={styles.fieldLabel}>Category</Text>
          <View style={styles.categoriesGrid}>
            {CATEGORIES.map((cat) => (
              <View key={cat} style={{ width: "48%" }}>
                <Text
                  style={[
                    styles.categoryOption,
                    selectedCategory === cat && styles.categoryOptionActive,
                  ]}
                  onPress={() => {
                    setSelectedCategory(cat);
                    setValue("category", cat);
                  }}
                >
                  {cat}
                </Text>
              </View>
            ))}
          </View>
          {errors.category && (
            <Text style={styles.error}>{errors.category.message}</Text>
          )}

          <Text style={styles.fieldLabel}>Description</Text>
          <Controller
            control={control}
            name="description"
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.descInput}
                multiline
                numberOfLines={6}
                placeholder="Describe your issue in detail..."
                placeholderTextColor={colors.textPlaceholder}
                value={value}
                onChangeText={onChange}
                textAlignVertical="top"
              />
            )}
          />
          {errors.description && (
            <Text style={styles.error}>{errors.description.message}</Text>
          )}

          <PrimaryButton
            title="Submit Ticket"
            onPress={handleSubmit(onSubmit)}
            loading={isPending}
            style={{ marginTop: 24 }}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingBottom: 40 },
    fieldLabel: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.sm,
      color: colors.textBody,
      marginBottom: 10,
    },
    categoriesGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 16,
    },
    categoryOption: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.sm,
      padding: 10,
      textAlign: "center",
      backgroundColor: colors.surface,
      marginBottom: 4,
    },
    categoryOptionActive: {
      color: colors.primary,
      borderColor: colors.primary,
      backgroundColor: colors.primary + "10",
    },
    descInput: {
      backgroundColor: colors.surface,
      borderRadius: radius.input,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textPrimary,
      height: 150,
    },
    error: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.error.text,
      marginTop: -8,
      marginBottom: 12,
    },
  });
