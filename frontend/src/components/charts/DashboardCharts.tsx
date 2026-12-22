"use client";

import React, { useState } from "react";
import { BarChart3, PieChart as PieIcon } from "lucide-react";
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
import { Card, CardContent, CardHeader } from "@/components/ui/Primitives";
import { DashboardSummary } from "@/types";

const DONUT_COLORS = ["#A90000", "#FFC400", "#7C3AED", "#059669", "#EA580C", "#6B7280", "#2563EB", "#0D9488"];

export function DashboardCharts({ data }: { data: DashboardSummary }) {
  const { department_workflow, by_category, monthly_trends, by_district, department_scorecard } = data.charts;
  const [selectedDept, setSelectedDept] = useState("ALL");

  const filteredWorkflow =
    selectedDept === "ALL"
      ? department_workflow
      : department_workflow.filter((d) => d.department === selectedDept);

  const categoryTotal = by_category.reduce((sum, item) => sum + item.value, 0);

  return (
    <div className="space-y-5">
      {/* Row 1: Grouped Department Workflow + Petitions by Category Donut */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <Card className="xl:col-span-7">
          <CardHeader>
            <div className="flex items-center gap-2 min-w-0">
              <BarChart3 className="h-4 w-4 text-[#A90000] shrink-0" />
              <h3 className="text-sm font-bold text-[#1F1A17] truncate">
                Department Workflow (Status Breakdown)
              </h3>
            </div>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="rounded-lg border border-[#E2D9CE] bg-[#FAF7F2] px-2.5 py-1 text-[11px] font-semibold text-[#4A413A] focus:outline-none focus:border-[#A90000]"
            >
              <option value="ALL">All Departments</option>
              {department_workflow.map((d) => (
                <option key={d.department} value={d.department}>
                  {d.department}
                </option>
              ))}
            </select>
          </CardHeader>
          <CardContent className="h-72 pt-4">
            {filteredWorkflow.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <div className="h-11 w-11 rounded-2xl bg-[#FAF7F2] border border-[#EDE7DF] flex items-center justify-center text-[#9A9087] mb-2.5">
                  <BarChart3 className="h-5 w-5" />
                </div>
                <p className="text-xs font-semibold text-[#3B332D]">No workflow data yet</p>
                <p className="text-[11px] text-[#8A8178] mt-0.5">Register petitions to populate department status charts.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredWorkflow} margin={{ top: 8, right: 12, left: -16, bottom: 12 }} barGap={3}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                  <XAxis dataKey="department" tick={{ fontSize: 10.5, fill: "#5C544D" }} axisLine={false} tickLine={false} interval={0} angle={-10} textAnchor="end" height={42} />
                  <YAxis tick={{ fontSize: 11, fill: "#7A7169" }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #EBE3D8", fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} iconType="square" />
                  <Bar dataKey="received" name="Received" fill="#A90000" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="in_progress" name="In Progress" fill="#FFC400" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="verification" name="Field Verification" fill="#7C3AED" radius={[4, 4, 0, 0]} maxBarSize={22} />
                  <Bar dataKey="resolved" name="Resolved" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="xl:col-span-5">
          <CardHeader>
            <div className="flex items-center gap-2">
              <PieIcon className="h-4 w-4 text-[#A90000]" />
              <h3 className="text-sm font-bold text-[#1F1A17]">Petitions by Category</h3>
            </div>
          </CardHeader>
          <CardContent className="h-72 flex flex-col sm:flex-row items-center gap-4">
            <div className="relative w-full sm:w-[54%] h-56 sm:h-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={by_category}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius="56%"
                    outerRadius="86%"
                    paddingAngle={2}
                    stroke="#FFFFFF"
                    strokeWidth={2}
                  >
                    {by_category.map((_, idx) => (
                      <Cell key={idx} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #EBE3D8", fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-extrabold text-[#1F1A17] tabular-nums leading-none">
                  {categoryTotal}
                </span>
                <span className="text-[11px] font-semibold text-[#7A7169] mt-0.5">Total</span>
              </div>
            </div>

            {/* Clean Percentage + Count Breakdown Legend */}
            <div className="w-full sm:w-[46%] space-y-2 text-xs overflow-y-auto max-h-56 pr-1">
              {by_category.length === 0 ? (
                <p className="text-tvk-muted text-center">No data yet</p>
              ) : (
                by_category.map((item, idx) => {
                  const pct = categoryTotal ? Math.round((item.value / categoryTotal) * 100) : 0;
                  return (
                    <div key={item.name} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                        />
                        <span className="text-[#3E362F] font-medium truncate">{item.name}</span>
                      </div>
                      <span className="font-bold text-[#1F1A17] whitespace-nowrap tabular-nums">
                        {pct}% <span className="text-[#8A8178] font-medium">({item.value})</span>
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Monthly Trends + District Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-[#1F1A17]">Monthly Petition Trends</h3>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthly_trends} margin={{ top: 10, right: 16, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: "#5C544D" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#7A7169" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #EBE3D8", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="received" name="Received" stroke="#A90000" strokeWidth={2.5} dot={{ r: 4, fill: "#A90000" }} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#059669" strokeWidth={2.5} dot={{ r: 4, fill: "#059669" }} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-[#1F1A17]">District-wise Petition Distribution</h3>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={by_district} margin={{ top: 10, right: 12, left: -16, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="district" tick={{ fontSize: 11, fill: "#5C544D" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#7A7169" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #EBE3D8", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="pending" name="Pending" fill="#FFC400" radius={[4, 4, 0, 0]} maxBarSize={32} />
                <Bar dataKey="resolved" name="Resolved" fill="#059669" radius={[4, 4, 0, 0]} maxBarSize={32} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Department Performance + Scorecard */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-[#1F1A17]">Department Performance</h3>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={department_scorecard} margin={{ top: 10, right: 12, left: -16, bottom: 18 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EFE9E0" vertical={false} />
                <XAxis dataKey="department" tick={{ fontSize: 10, fill: "#5C544D" }} axisLine={false} tickLine={false} angle={-10} textAnchor="end" height={45} />
                <YAxis tick={{ fontSize: 11, fill: "#7A7169" }} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid #EBE3D8", fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="resolved" name="Resolved" fill="#059669" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" name="Pending" fill="#2563EB" radius={[4, 4, 0, 0]} />
                <Bar dataKey="overdue" name="Overdue" fill="#A90000" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader>
            <h3 className="text-sm font-bold text-[#1F1A17]">Department Scorecard</h3>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#FAF7F2] text-[#6E655E] border-b border-[#EFE8DE]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-bold">Department</th>
                  <th className="text-right px-3 py-2.5 font-bold">Total</th>
                  <th className="text-right px-3 py-2.5 font-bold">Resolved</th>
                  <th className="text-right px-3 py-2.5 font-bold">Pending</th>
                  <th className="text-right px-3 py-2.5 font-bold">Overdue</th>
                  <th className="text-right px-4 py-2.5 font-bold">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1EBE2]">
                {department_scorecard.map((row) => (
                  <tr key={row.department} className="hover:bg-[#FAF7F2]/70">
                    <td className="px-4 py-2.5 font-semibold text-[#2A2420]">{row.department}</td>
                    <td className="text-right px-3 py-2.5 tabular-nums">{row.total}</td>
                    <td className="text-right px-3 py-2.5 text-[#059669] font-bold tabular-nums">{row.resolved}</td>
                    <td className="text-right px-3 py-2.5 text-[#2563EB] tabular-nums">{row.pending}</td>
                    <td className="text-right px-3 py-2.5 text-[#A90000] font-bold tabular-nums">{row.overdue}</td>
                    <td className="text-right px-4 py-2.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#FFF8E2] text-[#9A6B00] border border-[#F3DEA0] font-bold tabular-nums">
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
