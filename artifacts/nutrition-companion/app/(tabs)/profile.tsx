import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import { DietChoices, HEALTH_CONSENT_TEXT, HealthFields } from "@/components/profile";
import {
  AppText,
  Avatar,
  Button,
  Card,
  ChoiceChips,
  Dialog,
  ListRow,
  Notice,
  Screen,
  SectionHeader,
  SegmentedControl,
} from "@/components/ui";
import { useDeleteAccount, useProfile, useSendPasswordReset, useSignOut } from "@/hooks/account";
import { fromDateKey } from "@/lib/date";
import { formatNumber, formatWeight } from "@/lib/format";
import {
  ACTIVITY_LABELS,
  GENDER_LABELS,
  GOAL_LABELS,
  LANGUAGE_LABELS,
  MEAL_TIME_LABELS,
  NOTIFICATION_LABELS,
  ROUTINE_LABELS,
  type MealTimeKey,
  type NotificationPreferences,
} from "@/models";
import { errorMessage } from "@/services/errors";
import { colors, spacing } from "@/theme";

const notificationKeys = Object.keys(NOTIFICATION_LABELS) as (keyof NotificationPreferences)[];
const mealTimeKeys = Object.keys(MEAL_TIME_LABELS) as MealTimeKey[];
const UNITS = [
  { value: "kg", label: "Kilograms" },
  { value: "lb", label: "Pounds" },
] as const;

type Confirm = "consentOn" | "consentOff" | "signOut" | "delete" | null;

const listText = (items: string[]) => (items.length > 0 ? items.join(", ") : "None");

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, email, update, toggleListValue, setNotification, error } = useProfile();
  const signOut = useSignOut();
  const deleteAccount = useDeleteAccount();
  const passwordReset = useSendPasswordReset();
  const [notice, setNotice] = useState({ title: "", message: "" });
  const [noticeOpen, setNoticeOpen] = useState(false);
  const [confirm, setConfirm] = useState<Confirm>(null);
  const showNotice = (title: string, message: string) => {
    setNotice({ title, message });
    setNoticeOpen(true);
  };
  const edit = () => router.push("/edit-profile");

  const birthday = profile.dateOfBirth
    ? fromDateKey(profile.dateOfBirth).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })
    : "Not set";
  const mealTimes = mealTimeKeys
    .filter((key) => profile.mealTimes[key])
    .map((key) => `${MEAL_TIME_LABELS[key]} ${profile.mealTimes[key]}`)
    .join(" · ");

  const changePassword = () => {
    if (!email) return;
    passwordReset.mutate(email, {
      onSuccess: () => showNotice("Check your email", `We sent a link to ${email} to choose a new password.`),
      onError: (e) => showNotice("The link couldn't be sent", errorMessage(e)),
    });
  };

  const runConfirm = () => {
    const action = confirm;
    setConfirm(null);
    if (action === "consentOn") update({ healthConsent: true });
    if (action === "consentOff") update({ healthConsent: false, healthConsiderations: [] });
    if (action === "signOut") signOut.mutate(undefined, { onError: (e) => showNotice("Couldn't sign out", errorMessage(e)) });
    if (action === "delete") {
      deleteAccount.mutate(undefined, { onError: (e) => showNotice("Account not deleted", errorMessage(e)) });
    }
  };

  const confirmCopy: Record<Exclude<Confirm, null>, { title: string; message: string; label: string; destructive?: boolean }> = {
    consentOn: { title: "Store health information?", message: HEALTH_CONSENT_TEXT, label: "I agree" },
    consentOff: {
      title: "Withdraw consent?",
      message: "Your saved health conditions will be erased from your account.",
      label: "Withdraw",
      destructive: true,
    },
    signOut: { title: "Sign out?", message: "Your profile stays saved in your account.", label: "Sign out" },
    delete: {
      title: "Delete your account?",
      message: "This permanently deletes your account, profile, goals, food preferences and consent records. It can't be undone.",
      label: "Delete",
      destructive: true,
    },
  };
  const active = confirm ? confirmCopy[confirm] : null;

  return (
    <Screen title="Profile">
      <Card style={styles.account}>
        <Avatar name={profile.name} size={60} />
        <View style={styles.flex}>
          <AppText variant="title" numberOfLines={1}>
            {profile.name}
          </AppText>
          {email ? (
            <AppText variant="caption" color="textMuted" numberOfLines={1}>
              {email}
            </AppText>
          ) : null}
        </View>
        <Button label="Edit" icon="edit-2" variant="secondary" size="sm" onPress={edit} accessibilityLabel="Edit profile" />
      </Card>
      {error ? <Notice tone="danger" message={`Your last change wasn't saved. ${errorMessage(error)}`} /> : null}

      <SectionHeader title="Personal information" />
      <Card padded={false}>
        <ListRow icon="user" label="Name" value={profile.name} onPress={edit} />
        <ListRow
          icon="gift"
          label="Date of birth"
          value={profile.age !== null ? `${birthday} · ${profile.age} years` : birthday}
          onPress={edit}
          divider
        />
        <ListRow icon="smile" label="Gender" value={profile.gender ? GENDER_LABELS[profile.gender] : "Not set"} onPress={edit} divider />
        <ListRow
          icon="map-pin"
          label="Location"
          value={[profile.city, profile.country].filter(Boolean).join(", ") || "Not set"}
          onPress={edit}
          divider
        />
        <ListRow icon="globe" label="Language" value={LANGUAGE_LABELS[profile.language]} onPress={edit} divider />
      </Card>

      <SectionHeader title="Weight and height" />
      <Card padded={false}>
        <ListRow icon="activity" label="Weight" value={formatWeight(profile.weightKg, profile.weightUnit)} onPress={edit} />
        <ListRow icon="maximize-2" label="Height" value={`${formatNumber(profile.heightCm)} cm`} onPress={edit} divider />
      </Card>
      <SegmentedControl options={UNITS} value={profile.weightUnit} onChange={(weightUnit) => update({ weightUnit })} />

      <SectionHeader title="Nutrition goals" />
      <ChoiceChips options={GOAL_LABELS} value={profile.goal} onChange={(goal) => update({ goal })} />
      <Card padded={false}>
        <ListRow
          icon="target"
          label="Target weight"
          value={formatWeight(profile.targetWeightKg, profile.weightUnit)}
          onPress={edit}
        />
        <ListRow
          icon="zap"
          label="Daily calories"
          value={`${formatNumber(profile.dailyCalorieTarget)} kcal`}
          onPress={edit}
          divider
        />
      </Card>

      <SectionHeader title="Activity level" />
      <ChoiceChips options={ACTIVITY_LABELS} value={profile.activityLevel} onChange={(activityLevel) => update({ activityLevel })} />

      <SectionHeader title="Daily routine" />
      <ChoiceChips options={ROUTINE_LABELS} value={profile.routine} onChange={(routine) => update({ routine })} />
      <Card padded={false}>
        <ListRow icon="clock" label="Meal times" detail={mealTimes || "Not set"} onPress={edit} />
      </Card>

      <SectionHeader title="Dietary preferences" />
      <DietChoices value={profile} onChange={update} />
      <Card padded={false}>
        <ListRow icon="slash" label="Other restrictions" detail={listText(profile.restrictions)} onPress={edit} />
        <ListRow icon="thumbs-down" label="Disliked foods" detail={listText(profile.dislikedFoods)} onPress={edit} divider />
      </Card>

      <SectionHeader title="Health considerations" />
      <HealthFields
        consent={profile.healthConsent}
        onConsentChange={(on) => setConfirm(on ? "consentOn" : "consentOff")}
        values={profile.healthConsiderations}
        onToggle={(value) => toggleListValue("healthConsiderations", value)}
      />

      <SectionHeader title="Notifications" />
      <Card padded={false}>
        {notificationKeys.map((key, index) => (
          <ListRow
            key={key}
            label={NOTIFICATION_LABELS[key].title}
            detail={NOTIFICATION_LABELS[key].detail}
            divider={index > 0}
            right={
              <Switch
                value={profile.notifications[key]}
                onValueChange={(enabled) => setNotification(key, enabled)}
                accessibilityLabel={NOTIFICATION_LABELS[key].title}
                trackColor={{ false: colors.border, true: colors.mintAccent }}
                thumbColor={profile.notifications[key] ? colors.forest : colors.surface}
              />
            }
          />
        ))}
      </Card>
      <AppText variant="caption" color="textSubtle">
        Your choices are saved, but reminders aren't sent yet.
      </AppText>

      <SectionHeader title="Account" />
      <Card padded={false}>
        <ListRow icon="key" label="Change password" detail="We email you a link" onPress={changePassword} />
        <ListRow
          icon="download"
          label="Export my data"
          onPress={() => showNotice("Not available yet", "Exporting your data isn't built yet.")}
          divider
        />
        <ListRow
          icon="shield"
          label="Privacy"
          onPress={() =>
            showNotice(
              "Your information",
              "Your profile, goals and food preferences are stored in your account and only you can read them. Health conditions are stored only with your consent. A full privacy policy will be published before the app is released.",
            )
          }
          divider
        />
        <ListRow icon="log-out" label="Sign out" onPress={() => setConfirm("signOut")} divider />
        <ListRow icon="trash-2" label="Delete account" destructive onPress={() => setConfirm("delete")} divider />
      </Card>

      <AppText variant="caption" color="textSubtle" style={styles.version}>
        AI Nutrition Companion · version {Constants.expoConfig?.version ?? "1.0.0"}
      </AppText>

      <Dialog visible={noticeOpen} title={notice.title} message={notice.message} onClose={() => setNoticeOpen(false)} />
      <Dialog
        visible={confirm !== null}
        title={active?.title ?? ""}
        message={active?.message}
        confirmLabel={active?.label}
        destructive={active?.destructive}
        onConfirm={runConfirm}
        onClose={() => setConfirm(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  flex: { flex: 1, gap: spacing.xs },
  version: { textAlign: "center", marginTop: spacing.lg },
});
