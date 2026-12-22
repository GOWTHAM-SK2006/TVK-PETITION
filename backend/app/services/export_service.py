import csv
import io
from typing import List, Sequence
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle


def generate_csv_bytes(headers: Sequence[str], rows: List[Sequence]) -> bytes:
    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(headers)
    for row in rows:
        writer.writerow(["" if v is None else str(v) for v in row])
    # UTF-8 BOM for proper Tamil Unicode rendering in Microsoft Excel
    return ("\ufeff" + buf.getvalue()).encode("utf-8")


def generate_excel_bytes(title: str, headers: Sequence[str], rows: List[Sequence]) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]

    header_fill = PatternFill(start_color="A90000", end_color="A90000", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True, size=11)

    ws.append([f"TVK Makkal Sevai — {title}"])
    ws.cell(row=1, column=1).font = Font(bold=True, size=13, color="A90000")
    ws.append([])
    ws.append(list(headers))

    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=3, column=col_idx)
        cell.fill = header_fill
        cell.font = header_font

    for row in rows:
        ws.append(["" if v is None else str(v) for v in row])

    for col in ws.columns:
        max_len = max((len(str(cell.value or "")) for cell in col), default=10)
        ws.column_dimensions[col[0].column_letter].width = min(max_len + 4, 42)

    out = io.BytesIO()
    wb.save(out)
    return out.getvalue()


def generate_pdf_bytes(title: str, headers: Sequence[str], rows: List[Sequence]) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=landscape(A4), leftMargin=24, rightMargin=24, topMargin=28, bottomMargin=28)
    styles = getSampleStyleSheet()
    elements = [
        Paragraph(f"<font color='#A90000'><b>TVK Makkal Sevai</b></font> — {title}", styles["Title"]),
        Spacer(1, 10),
    ]

    data = [list(headers)] + [["" if v is None else str(v)[:45] for v in r] for r in rows[:200]]
    table = Table(data, repeatRows=1)
    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#A90000")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F7F5F0")]),
            ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#DDDDDD")),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ])
    )
    elements.append(table)
    doc.build(elements)
    return buf.getvalue()
