"use client";

import React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "@/lib/constants";
import { Card, CardContent, CardHeader } from "@/components/ui/Primitives";
import { DashboardSummary } from "@/types";

export function DashboardCharts({ data }: { data: DashboardSummary }) {
  const { department_workflow, by_category, monthly_trends, by_district, department_scorecard } = data.charts;

  return (
    <div className="space-y-6">
      {/* Row 1: Department Workflow + Petitions by Category */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Card className="xl:col-span-2">
          <CardHeader>
            <h3 className="text-sm font-bold text-tvk-text">A. Department Workflow (Status Breakdown)</h3>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={department_workflow} margin={{ top: 10, right: 10, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDE8E0" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} interval={0} angle={-12} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="received" name="Received" stackId="a" fill="#2563EB" />
                <Bar dataKey="verification" name="Field Verification" stackId="a" fill="#FFC400" />
                <Bar dataKey="in_progress" name="In Progress" stackId="a" fill="#7C3AED" />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-tvk-text">B. Petitions by Category</h3>
          </CardHeader>
          <CardContent className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={by_category} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {by_category.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Monthly Trends + District Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-tvk-text">C. Monthly Petition Trends</h3>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly_trends} margin={{ top: 10, right: 16, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDE8E0" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="received" name="Received" stroke="#A90000" strokeWidth={2.5} dot={{ r: 4 }} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#059669" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-tvk-text">D. District-wise Petition Distribution</h3>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={by_district} margin={{ top: 10, right: 12, left: -12, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDE8E0" />
                <XAxis dataKey="district" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="pending" name="Pending" fill="#FFC400" radius={[4, 4, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Department Performance Chart + Scorecard Table */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-tvk-text">E. Department Performance (Resolved / Pending / Overdue)</h3>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={department_scorecard} margin={{ top: 10, right: 12, left: -12, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDE8E0" />
                <XAxis dataKey="department" tick={{ fontSize: 10 }} angle={-12} textAnchor="end" height={50} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="resolved" name="Resolved" fill="#059669" />
                <Bar dataKey="pending" name="Pending" fill="#2563EB" />
                <Bar dataKey="overdue" name="Overdue" fill="#A90000" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-tvk-text">G. Department Scorecard</h3>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-tvk-bg text-tvk-muted">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Department</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Total</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Resolved</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Pending</th>
                  <th className="text-right px-3 py-2.5 font-semibold">Overdue</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tvk-border">
                {department_scorecard.map((row) => (
                  <tr key={row.department} className="hover:bg-tvk-bg/50">
                    <td className="px-4 py-2.5 font-medium text-tvk-text">{row.department}</td>
                    <td className="text-right px-3 py-2.5">{row.total}</td>
                    <td className="text-right px-3 py-2.5 text-emerald-700 font-semibold">{row.resolved}</td>
                    <td className="text-right px-3 py-2.5 text-blue-700">{row.pending}</td>
                    <td className="text-right px-3 py-2.5 text-tvk-red font-semibold">{row.overdue}</td>
                    <td className="text-right px-4 py-2.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                        {row.resolution_rate}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
