package ir.choghokvoice.app

import android.content.Context
import android.text.TextDirectionHeuristics
import java.io.OutputStream
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

data class Export(val text:String,val english:Boolean,val format:String,val requested:String){
    val mime=if(format=="xlsx")"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" else if(format=="docx")"application/vnd.openxmlformats-officedocument.wordprocessingml.document" else "application/pdf"
    private val base=requested.trim().replace(Regex("(?i)\\.(pdf|docx|xlsx)$"),"")
        .filter{ it.code>=32 && it !in "/\\:*?\"<>|" && it !in '\u202a'..'\u202e' }
        .trim(' ','.').take(70).ifBlank{"Choghok"}
    val filename="$base.$format"
    fun write(ctx:Context,output:OutputStream){
        if(format=="xlsx"){TranscriptSheet.write(text,english,output);return}
        if(format=="pdf"){TranscriptPdf.write(ctx,text,english,output);return}
        ZipOutputStream(output).use { zip ->
            fun entry(name:String,xml:String){
                zip.putNextEntry(ZipEntry(name))
                zip.write(xml.toByteArray())
                zip.closeEntry()
            }
            entry("[Content_Types].xml","""<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>""")
            entry("_rels/.rels","""<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>""")
            zip.putNextEntry(ZipEntry("word/document.xml"))
            val writer=zip.bufferedWriter()
            writer.write("""<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>""")
            for(line in text.lineSequence()){
                val rtl=TextDirectionHeuristics.FIRSTSTRONG_LTR.isRtl(line,0,line.length)
                val safe=line.filter{it.code>=32||it=='\t'}.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")
                writer.write("<w:p><w:pPr>")
                if(rtl)writer.write("<w:bidi/>")
                writer.write("""<w:spacing w:after="140" w:line="360" w:lineRule="auto"/><w:jc w:val="${if(rtl)"right" else "left"}"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri" w:cs="Tahoma"/><w:sz w:val="26"/><w:szCs w:val="26"/>""")
                if(rtl)writer.write("<w:rtl/>")
                writer.write("""</w:rPr><w:t xml:space="preserve">$safe</w:t></w:r></w:p>""")
            }
            writer.write("""<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1200" w:bottom="1200" w:left="1200" w:right="1200" w:header="600" w:footer="600" w:gutter="0"/></w:sectPr></w:body></w:document>""")
            writer.flush()
            zip.closeEntry()
        }
    }
}
