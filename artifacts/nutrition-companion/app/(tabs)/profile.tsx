import Constants from "expo-constants";
import { useRouter } from "expo-router";
import { useState } from "react";
import { StyleSheet, Switch, View } from "react-native";

import {
  AppText,
  Avatar,
  Button,
  Card,
  Chip,
  Dialog,
  ListRow,
  SampleDataBadge,
  Screen,
  SectionHeader,
  SegmentedControl,
} from "@/components/ui";
import { formatNumber, formatWeight } from "@/lib/format";
import {
  ACTIVITY_LABELS,
  ALLERGY_OPTIONS,
  DIET_LABELS,
  GOAL_LABELS,
  HEALTH_OPTIONS,
  NOTIFICATION_LABELS,
  type ActivityLevel,
  type DietaryPreference,
  type Goal,
  type NotificationPreferences,
} from "@/models";
import { useProfileStore } from "@/store/useProfileStore";
import { colors, spacing } from "@/theme";

const goals = Object.keys(GOAL_LABELS) as Goal[];
const activityLevels = Object.keys(ACTIVITY_LABELS) as ActivityLevel[];
const diets = Object.keys(DIET_LABELS) as DietaryPreference[];
const notificationKeys = Object.keys(NOTIFICATION_LABELS) as (keyof NotificationPreferences)[];
const UNITS = [
  { value: "kg", label: "Kilograms" },
  { value: "lb", label: "Pounds" },
] as const;

const ACCOUNT_NOTICE = "Accounts aren't connected yet. This will work once sign-in is added.";

export default function ProfileScreen() {
  const router = useRouter();
  const { profile, isDemo, update, toggleListValue, setNotification } = useProfileStore();
  const [noticeText, setNoticeText] = useState(ACCOUNT_NOTICE);
  const [noticeOpen, setNoticeOpen] = useState(false);
  const setNotice = (text: string) => {
    setNoticeText(text);
    setNoticeOpen(true);
  };
  const edit = () => router.push("/edit-profile");

  return (
    <Screen title="Profile">
      <Card style={styles.account}>
        <Avatar name={profile.name} size={60} />
        <View style={styles.flex}>
          <AppText variant="title" numberOfLines={1}>
            {profile.name}
          </AppText>
          {isDemo ? <SampleDataBadge label="Demo profile" /> : null}
        </View>
        <Button label="Edit" icon="edit-2" variant="secondary" size="sm" onPress={edit} accessibilityLabel="Edit profile" />
      </Card>
      {isDemo ? (
        <AppText variant="caption" color="textSubtle">
          This is an example profile, not a real person. Changes you make last until you close the app.
        </AppText>
      ) : null}

      <SectionHeader title="Personal information" />
      <Card padded={false}>
        <ListRow icon="user" label="Name" value={profile.name} onPress={edit} />
        <ListRow icon="gift" label="Age" value={`${profile.age} years`} onPress={edit} divider />
      </Card>

      <SectionHeader title="Weight and height" />
      <Card padded={false}>
        <ListRow icon="activity" label="Weight" value={formatWeight(profile.weightKg, profile.weightUnit)} onPress={edit} />
        <ListRow icon="maximize-2" label="Height" value={`${formatNumber(profile.heightCm)} cm`} onPress={edit} divider />
      </Card>
      <SegmentedControl options={UNITS} value={profile.weightUnit} onChange={(weightUnit) => update({ weightUnit })} />

      <SectionHeader title="Nutrition goals" />
      <View style={styles.chips}>
        {goals.map((goal) => (
          <Chip key={goal} label={GOAL_LABELS[goal]} selected={profile.goal === goal} onPress={() => update({ goal })} />
        ))}
      </View>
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
      <View style={styles.chips}>
        {activityLevels.map((level) => (
          <Chip
            key={level}
            label={ACTIVITY_LABELS[level]}
            selected={profile.activityLevel === level}
            onPress={() => update({ activityLevel: level })}
          />
        ))}
      </View>

      <SectionHeader title="Dietary preference" />
      <View style={styles.chips}>
        {diets.map((diet) => (
          <Chip
            key={diet}
            label={DIET_LABELS[diet]}
            selected={profile.dietaryPreference === diet}
            onPress={() => update({ dietaryPreference: diet })}
          />
        ))}
      </View>

      <SectionHeader title="Allergies" />
      <View style={styles.chips}>
        {ALLERGY_OPTIONS.map((option) => (
          <Chip
            key={option}
            multi
            label={option}
            selected={profile.allergies.includes(option)}
            onPress={() => toggleListValue("allergies", option)}
          />
        ))}
      </View>

      <SectionHeader title="Health considerations" />
      <View style={styles.chips}>
        {HEALTH_OPTIONS.map((option) => (
          <Chip
            key={option}
            multi
            label={option}
            selected={profile.healthConsiderations.includes(option)}
            onPress={() => toggleListValue("healthConsiderations", option)}
          />
        ))}
      </View>
      <AppText variant="caption" color="textSubtle">
        Used to shape suggestions. This app does not give medical advice.
      </AppText>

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
        Your choices are kept, but reminders aren't sent yet.
      </AppText>

      <SectionHeader title="Account" />
      <Card padded={false}>
        <ListRow icon="log-in" label="Sign in or create account" onPress={() => setNotice(ACCOUNT_NOTICE)} />
        <ListRow icon="download" label="Export my data" onPress={() => setNotice(ACCOUNT_NOTICE)} divider />
        <ListRow
          icon="shield"
          label="Privacy"
          onPress={() => setNotice("Nothing you enter leaves this phone yet. A privacy policy will be published before sign-in is added.")}
          divider
        />
        <ListRow icon="trash-2" label="Delete account" destructive onPress={() => setNotice(ACCOUNT_NOTICE)} divider />
      </Card>

      <AppText variant="caption" color="textSubtle" style={styles.version}>
        AI Nutrition Companion · version {Constants.expoConfig?.version ?? "1.0.0"}
      </AppText>

      <Dialog visible={noticeOpen} title="Not available yet" message={noticeText} onClose={() => setNoticeOpen(false)} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  account: { flexDirection: "row", alignItems: "center", gap: spacing.lg },
  flex: { flex: 1, gap: spacing.xs },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  version: { textAlign: "center", marginTop: spacing.lg },
});
