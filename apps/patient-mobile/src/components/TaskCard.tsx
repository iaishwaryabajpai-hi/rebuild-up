import React from 'react';
import { StyleSheet, View, Text, TouchableOpacity } from 'react-native';
import { CarePlanTask } from '../types';

interface TaskCardProps {
  task: CarePlanTask;
  onToggle: (taskId: string, currentStatus: string) => void;
  isLoading?: boolean;
}

// Category label mapping
const categoryLabel = (cat?: string): string => {
  switch (cat?.toUpperCase()) {
    case 'MEDICATION': return 'Medication';
    case 'EXERCISE': case 'MOVEMENT': return 'Movement';
    case 'LOGGING': case 'MONITORING': return 'Logging';
    case 'NUTRITION': case 'DIET': return 'Nutrition';
    default: return 'Task';
  }
};

export const TaskCard: React.FC<TaskCardProps> = ({ task, onToggle, isLoading }) => {
  const isCompleted = task.status === 'COMPLETED';

  return (
    <TouchableOpacity
      style={styles.container}
      onPress={() => onToggle(task.id, task.status)}
      disabled={isLoading}
      activeOpacity={0.7}
    >
      {/* Checkbox */}
      <View style={[styles.checkbox, isCompleted && styles.checkboxChecked]}>
        {isCompleted && <Text style={styles.checkmark}>✓</Text>}
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text style={[styles.title, isCompleted && styles.titleCompleted]}>
          {task.description}
        </Text>
        <View style={styles.metaRow}>
          <View style={[styles.categoryPill, isCompleted && styles.categoryPillDone]}>
            <Text style={[styles.categoryText, isCompleted && styles.categoryTextDone]}>
              {categoryLabel((task as any).category || task.type)}
            </Text>
          </View>
          {(task.dueAt || (task as any).scheduledTime) && (
            <Text style={styles.timeText}>{task.dueAt || (task as any).scheduledTime}</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C7D0D6',
    gap: 12,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#C7D0D6',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkboxChecked: {
    backgroundColor: '#4F7A5C',
    borderColor: '#4F7A5C',
  },
  checkmark: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '800',
  },
  content: {
    flex: 1,
    gap: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10243E',
    lineHeight: 20,
  },
  titleCompleted: {
    color: '#3D4B5C',
    textDecorationLine: 'line-through',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  categoryPill: {
    backgroundColor: '#EEF3F5',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  categoryPillDone: {
    backgroundColor: 'rgba(79, 122, 92, 0.08)',
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#3D4B5C',
  },
  categoryTextDone: {
    color: '#4F7A5C',
  },
  timeText: {
    fontSize: 11,
    color: '#3D4B5C',
  },
});
