import React from 'react';
import { Text, View } from 'react-native';
import { CalendarClock } from 'lucide-react-native';
import type { Lead } from '@/types';
import { colors, fonts, leadStatusColor } from '@/constants';
import { Badge, Card } from './ui';
import { formatDate, isDueByToday } from '@/utils/format';

const initials = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? '').join('');

export function LeadCard({ lead, onPress }: { lead: Lead; onPress: () => void }) {
  const due = isDueByToday(lead.nextFollowUpAt);
  const tone = leadStatusColor[lead.status];
  return (
    <Card onPress={onPress} style={{ padding: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
        <View style={{ width: 42, height: 42, borderRadius: 10, backgroundColor: tone + '14', borderWidth: 1, borderColor: tone + '3D', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: tone, fontFamily: fonts.mono, fontSize: 12.5, fontWeight: '600', letterSpacing: 0.5 }}>{initials(lead.recruiterName)}</Text>
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Text style={{ color: colors.text, fontFamily: fonts.sans, fontSize: 16, fontWeight: '600', letterSpacing: -0.2, flex: 1 }} numberOfLines={1}>{lead.recruiterName}</Text>
            <Badge label={lead.status} color={tone} />
          </View>
          <Text style={{ color: colors.muted, fontFamily: fonts.sans, fontSize: 13.5, marginTop: 3 }} numberOfLines={1}>
            {lead.companyName}{lead.jobTitle ? ` · ${lead.jobTitle}` : ''}
          </Text>
          <Text style={{ color: colors.faint, fontFamily: fonts.mono, fontSize: 11.5, marginTop: 5 }} numberOfLines={1}>{lead.email}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginTop: 14, paddingTop: 11, borderTopWidth: 1, borderTopColor: colors.border }}>
        {lead.nextFollowUpAt ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <CalendarClock size={14} color={due ? colors.warning : colors.muted} />
            <Text style={{ color: due ? colors.warning : colors.muted, fontFamily: fonts.sans, fontSize: 12, fontWeight: due ? '600' : '500' }}>
              {due ? 'Follow up due' : 'Follow up'} {formatDate(lead.nextFollowUpAt)}
            </Text>
          </View>
        ) : (
          <Text style={{ color: colors.faint, fontFamily: fonts.sans, fontSize: 12 }}>No follow-up scheduled</Text>
        )}
        <Text style={{ color: colors.faint, fontFamily: fonts.mono, fontSize: 10, letterSpacing: 0.7 }}>ADDED {formatDate(lead.createdAt).toUpperCase()}</Text>
      </View>
    </Card>
  );
}
