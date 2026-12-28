package ir.choghokvoice.app

import android.text.TextDirectionHeuristics
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

internal object TranscriptSheet {
    private const val ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main"
    private const val rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
    private const val rels = "http://schemas.openxmlformats.org/package/2006/relationships"
    private const val mime = "application/vnd.openxmlformats-officedocument.spreadsheetml"

    fun write(text: String, english: Boolean, output: OutputStream) {
        ZipOutputStream(output).use { zip ->
            fun entry(name: String, xml: String) {
                zip.putNextEntry(ZipEntry(name))
                zip.write(xml.toByteArray())
                zip.closeEntry()
            }
            entry("[Content_Types].xml", """<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
              <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
              <Default Extension="xml" ContentType="application/xml"/>
              <Override PartName="/xl/workbook.xml" ContentType="$mime.sheet.main+xml"/>
              <Override PartName="/xl/worksheets/sheet1.xml" ContentType="$mime.worksheet+xml"/>
              <Override PartName="/xl/styles.xml" ContentType="$mime.styles+xml"/></Types>""")
            entry("_rels/.rels", """<Relationships xmlns="$rels"><Relationship Id="rId1" Type="$rel/officeDocument" Target="xl/workbook.xml"/></Relationships>""")
            entry("xl/workbook.xml", """<workbook xmlns="$ns" xmlns:r="$rel"><sheets><sheet name="Choghok" sheetId="1" r:id="rId1"/></sheets></workbook>""")
            entry("xl/_rels/workbook.xml.rels", """<Relationships xmlns="$rels">
              <Relationship Id="rId1" Type="$rel/worksheet" Target="worksheets/sheet1.xml"/>
              <Relationship Id="rId2" Type="$rel/styles" Target="styles.xml"/></Relationships>""")
            entry("xl/styles.xml", """<styleSheet xmlns="$ns">
              <fonts count="2"><font><name val="Tahoma"/><sz val="11"/></font><font><b/><color rgb="FFFFFFFF"/><name val="Tahoma"/><sz val="11"/></font></fonts>
              <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF235AC1"/><bgColor indexed="64"/></patternFill></fill></fills>
              <borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
              <cellXfs count="3">
                <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
                <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
                <xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment wrapText="1" vertical="center" readingOrder="0"/></xf>
              </cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>""")
            zip.putNextEntry(ZipEntry("xl/worksheets/sheet1.xml"))
            val w=zip.bufferedWriter()
            val rtl=TextDirectionHeuristics.FIRSTSTRONG_LTR.isRtl(text,0,text.length)
            w.write("""<worksheet xmlns="$ns"><sheetViews><sheetView workbookViewId="0" rightToLeft="${if(rtl)1 else 0}"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews>
              <cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="2" width="88" customWidth="1"/></cols>
              <sheetData><row r="1" ht="30" customHeight="1"><c r="A1" s="1" t="inlineStr"><is><t>${if(english)"No." else "ردیف"}</t></is></c>
              <c r="B1" s="1" t="inlineStr"><is><t>${if(english)"Transcript" else "متن گفتار"}</t></is></c></row>""")
            var row=1
            for(line in text.lineSequence().filter{it.isNotBlank()}){
                var from=0
                while(from<line.length){
                    var to=minOf(from+900,line.length)
                    if(to<line.length){
                        val space=line.lastIndexOf(' ',to-1)
                        if(space>from+450)to=space+1
                        if(line[to-1].isHighSurrogate())to--
                    }
                    val part=line.substring(from,to)
                    from=to
                    val escaped=part.filter{it.code>=32||it=='\t'}.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")
                    row++
                    val h=32+(part.length/65)*21
                    // Always inline text, even when the user dictates a formula-like prefix.
                    w.write("""<row r="$row" ht="$h" customHeight="1"><c r="A$row"><v>${row-1}</v></c><c r="B$row" t="inlineStr" s="2"><is><t xml:space="preserve">$escaped</t></is></c></row>""")
                }
            }
            w.write("</sheetData></worksheet>")
            w.flush()
            zip.closeEntry()
        }
    }
}
