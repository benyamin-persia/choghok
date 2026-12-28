package ir.choghokvoice.app

import android.content.Context
import android.graphics.*
import android.graphics.pdf.PdfDocument
import android.text.*
import java.io.OutputStream

internal object TranscriptPdf {
    private const val width = 595
    private const val height = 842
    private const val inset = 45
    private const val column = width - 2 * inset
    private const val body = 692

    fun write(context:Context, text:String, english:Boolean, output:OutputStream) {
        val vazir = Typeface.createFromAsset(context.assets,"vazir.ttf")
        val latin = Typeface.create("sans-serif",Typeface.NORMAL)
        val hasArabic = text.any { it in '\u0600'..'\u06ff' || it in '\u0750'..'\u077f' }
        val ink = TextPaint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface = if(hasArabic) vazir else latin
            textSize = 13f
            color = Color.rgb(24,38,58)
        }
        val layout = StaticLayout.Builder.obtain(text,0,text.length,ink,column)
            .setAlignment(Layout.Alignment.ALIGN_NORMAL)
            .setTextDirection(TextDirectionHeuristics.FIRSTSTRONG_LTR)
            .setLineSpacing(5f,1.14f)
            .setIncludePad(true).build()
        val starts = mutableListOf(0)
        for(line in 1 until layout.lineCount) {
            if(layout.getLineBottom(line)-layout.getLineTop(starts.last())>body)starts.add(line)
        }
        val heading=Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface=Typeface.create(if(english)latin else vazir,Typeface.BOLD)
            color=Color.rgb(30,82,173)
            textSize=18f
            textAlign=if(english)Paint.Align.LEFT else Paint.Align.RIGHT
        }
        val rule=Paint().apply{color=Color.rgb(214,226,243);strokeWidth=1f}
        val foot=Paint(Paint.ANTI_ALIAS_FLAG).apply {
            typeface=latin;textSize=10f;color=Color.rgb(85,103,132);textAlign=Paint.Align.CENTER
        }
        val doc=PdfDocument()
        try {
            for((index,first) in starts.withIndex()){
                val page=doc.startPage(PdfDocument.PageInfo.Builder(width,height,index+1).create())
                val c=page.canvas
                val top=layout.getLineTop(first)
                val bottom=layout.getLineBottom((starts.getOrNull(index+1)?:layout.lineCount)-1)
                c.drawText(if(english)"Choghok" else "چُغُک",if(english)45f else 550f,48f,heading)
                c.drawLine(45f,64f,550f,64f,rule)
                c.save()
                c.translate(inset.toFloat(),81f)
                c.clipRect(-4f,-1f,column+4f,(bottom-top).toFloat())
                c.translate(0f,-top.toFloat())
                layout.draw(c)
                c.restore()
                c.drawLine(45f,789f,550f,789f,rule)
                c.drawText("${index+1} / ${starts.size}",width/2f,810f,foot)
                doc.finishPage(page)
            }
            doc.writeTo(output)
        }finally{doc.close()}
    }
}
