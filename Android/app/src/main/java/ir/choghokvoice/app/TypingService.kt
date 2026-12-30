package ir.choghokvoice.app

import android.accessibilityservice.AccessibilityService
import android.accessibilityservice.InputMethod
import android.app.KeyguardManager
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.os.SystemClock
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.text.InputType
import android.view.*
import android.view.accessibility.AccessibilityEvent
import android.view.inputmethod.EditorInfo
import android.view.inputmethod.SurroundingText
import android.widget.ImageButton
import androidx.annotation.RequiresApi

@RequiresApi(33)
class TypingService : AccessibilityService() {
    companion object {
        @Volatile var connected: TypingService? = null
            private set
    }
    private val wm by lazy { getSystemService(WindowManager::class.java) }
    private fun dp(value:Int)=(resources.displayMetrics.density*value).toInt()
    private val prefs by lazy { getSharedPreferences("typing", MODE_PRIVATE) }
    private val params by lazy {
        WindowManager.LayoutParams(dp(48),dp(48),WindowManager.LayoutParams.TYPE_ACCESSIBILITY_OVERLAY,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
            PixelFormat.TRANSLUCENT).apply {
            gravity=Gravity.TOP or Gravity.LEFT
            x=prefs.getInt("x",resources.displayMetrics.widthPixels-width-dp(14))
            y=prefs.getInt("y",resources.displayMetrics.heightPixels/3)
        }
    }
    private val button by lazy {
        VoiceButton(this).apply {
            elevation=dp(3).toFloat()
            setOnClickListener { session?.toggleTyping() }
            var dx=0f
            var dy=0f
            var moved=false
            val threshold=ViewConfiguration.get(context).scaledTouchSlop
            setOnTouchListener { v,e->
                when(e.actionMasked){
                    MotionEvent.ACTION_DOWN->{
                        dx=e.rawX-params.x
                        dy=e.rawY-params.y
                        moved=false
                    }
                    MotionEvent.ACTION_MOVE->{
                        val x=(e.rawX-dx).toInt()
                        val y=(e.rawY-dy).toInt()
                        if(moved || kotlin.math.abs(x-params.x)+kotlin.math.abs(y-params.y)>threshold){
                            moved=true
                            params.x=x
                            params.y=y
                            updateWindow { position() }
                        }
                    }
                    MotionEvent.ACTION_UP->if(!moved)v.performClick()
                        else prefs.edit().putInt("x",params.x).putInt("y",params.y).apply()
                }
                true
            }
        }
    }
    private fun position(){
        val bounds=wm.currentWindowMetrics.bounds
        params.x=params.x.coerceIn(0,maxOf(0,bounds.width()-params.width))
        params.y=params.y.coerceIn(0,maxOf(0,bounds.height()-params.height-dp(56)))
        if(button.isAttachedToWindow)wm.updateViewLayout(button,params)
    }
    // The accessibility window token can expire between checking the service and drawing.
    private inline fun updateWindow(change:()->Unit){
        try{change()}catch(_:RuntimeException){
            val owner=session
            session=null
            if(button.isAttachedToWindow)runCatching{wm.removeViewImmediate(button)}
            owner?.typingWindowLost()
        }
    }
    override fun onConfigurationChanged(config:android.content.res.Configuration){
        super.onConfigurationChanged(config)
        if(session!=null)updateWindow { position() }
    }

    val enabled get()=session!=null
    @Volatile private var session:FloatingService?=null
    private var editor:EditorInfo?=null
    private fun allowed(info:EditorInfo?):Boolean {
        if(info==null || info.packageName.isNullOrBlank() || info.packageName==packageName ||
            getSystemService(KeyguardManager::class.java).isKeyguardLocked)return false
        val type=info.inputType
        if(type and InputType.TYPE_MASK_CLASS != InputType.TYPE_CLASS_TEXT)return false
        return when(type and InputType.TYPE_MASK_VARIATION){
            InputType.TYPE_TEXT_VARIATION_PASSWORD,InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD,
            InputType.TYPE_TEXT_VARIATION_WEB_PASSWORD->false
            else->true
        }
    }
    override fun onCreateInputMethod()=object:InputMethod(this){
        override fun onStartInput(attribute:EditorInfo,restarting:Boolean){
            super.onStartInput(attribute,restarting)
            changeEditor(attribute,restarting)
        }
        override fun onFinishInput(){
            changeEditor(null)
            super.onFinishInput()
        }
        override fun onUpdateSelection(oldSelStart:Int,oldSelEnd:Int,newSelStart:Int,newSelEnd:Int,
                                       candidatesStart:Int,candidatesEnd:Int){
            val next=selectionOf(newSelStart,newSelEnd)
            if(next!=selection){
                button.removeCallbacks(unconfirmed)
                if(finalOnly)session?.cancelTyping(fieldChanged=true)
                selection=next
            }
        }
    }
    private fun selectionOf(start:Int,end:Int):IntRange? =
        if(start<0 || end<0)null else minOf(start,end)..maxOf(start,end)
    private var selection:IntRange?=null
    private val unconfirmed=Runnable { session?.typingUnconfirmed() }
    private fun changeEditor(info:EditorInfo?,restarting:Boolean=false){
        button.removeCallbacks(unconfirmed)
        val previous=editor
        val next=info?.let{selectionOf(it.initialSelStart,it.initialSelEnd)}
        val sameField=restarting && previous!=null && info!=null &&
            previous.packageName==info.packageName && previous.fieldId==info.fieldId &&
            previous.fieldName==info.fieldName && allowed(previous) && allowed(info)
        // A restart is not a focus change. The new connection may still be
        // starting up, so check the actual caret and suffix at the next write.
        if(!sameField || (finalOnly && (next==null || next!=selection))){
            session?.cancelTyping(fieldChanged=true)
            endTyping()
        }
        selection=next
        editor=info
        refresh()
    }
    fun attach(owner:FloatingService?){
        if(owner==null){
            button.removeCallbacks(unconfirmed)
            endTyping()
        }
        session=owner
        refresh()
    }
    fun refresh(){
        if(session==null || !allowed(editor)){
            if(button.isAttachedToWindow)updateWindow { wm.removeViewImmediate(button) }
        }else if(!button.isAttachedToWindow){
            updateWindow {
                position()
                wm.addView(button,params)
            }
        }
    }
    fun showLevels(owner:FloatingService,levels:FloatArray){
        if(session===owner)button.updateLevels(levels)
    }
    fun showState(recording:Boolean,busy:Boolean,language:String,label:String){
        button.apply {
            languageCode=language
            contentDescription="$label · $language"
            alpha=if(recording || busy)0.96f else 0.87f
            metering=recording
            background=GradientDrawable().apply {
                shape=GradientDrawable.OVAL
                setColor(Color.parseColor(if(recording)"#DA3449" else "#174EC0"))
                setStroke(dp(2),0x55FFFFFF)
            }
            val pad=if(recording || busy)dp(13) else 0
            setPadding(pad,if(busy)dp(7) else 0,pad,if(busy)dp(18) else 0)
            if(recording){
                setImageDrawable(null)
            }else if(busy){
                scaleType=android.widget.ImageView.ScaleType.FIT_CENTER
                setImageResource(android.R.drawable.ic_popup_sync)
                setColorFilter(Color.WHITE)
            }else{
                clearColorFilter()
                setImageResource(R.drawable.bird)
                scaleType=android.widget.ImageView.ScaleType.MATRIX
                // The launcher art has a large adaptive-icon safe margin.
                val size=params.width.toFloat()
                imageMatrix=android.graphics.Matrix().apply {
                    val scale=size*1.02f/drawable.intrinsicWidth
                    setScale(scale,scale)
                    postTranslate(-size*.01f,-size*.115f)
                }
            }
        }
    }
    private var cursor:Int?=null
    private var written=""
    private var finalOnly=false

    private fun SurroundingText.absoluteSelection():IntRange? {
        if(offset<0 || offset>Int.MAX_VALUE-text.length ||
            selectionStart !in 0..text.length || selectionEnd !in 0..text.length)return null
        return selectionOf(offset+selectionStart,offset+selectionEnd)
    }

    fun beginTyping():Boolean {
        if(!allowed(editor))return false
        val connection=inputMethod?.currentInputConnection ?:return false
        button.removeCallbacks(unconfirmed)
        written=""
        // Only ask for the cursor position. Some editors don't report absolute offsets.
        val range=connection.getSurroundingText(0,0,0)?.absoluteSelection()
        if(range!=null)selection=range
        cursor=range?.takeIf{it.first==it.last}?.first
        finalOnly=cursor==null
        return true
    }

    private fun matchesDictation(replace:Int=0):Boolean {
        val end=cursor ?:return false
        val checkLength=maxOf(replace,minOf(written.length,32))
        val range=inputMethod?.currentInputConnection?.getSurroundingText(checkLength,0,0) ?:return false
        return range.absoluteSelection()==end..end && range.selectionStart>=checkLength &&
            range.text.subSequence(range.selectionStart-checkLength,range.selectionStart).toString()==written.takeLast(checkLength)
    }

    fun writeSpeech(text:String,final:Boolean):Boolean {
        if(!allowed(editor))return false
        val connection=inputMethod?.currentInputConnection ?:return false
        val end=cursor
        if(end==null){
            // Preserve single-commit behavior for selections and unsupported editors.
            if(!finalOnly)return false
            if(final && text.isNotEmpty()){
                val current=connection.getSurroundingText(0,0,0)?.absoluteSelection()
                if(current!=null && selection!=null && current!=selection)return false
                connection.commitText(text,1,null)
                // commitText has no result. A selection update normally acknowledges
                // it. Never retry blindly, as that could insert the text twice.
                button.postDelayed(unconfirmed,1000)
            }
            return true
        }
        if(text==written)return !final || text.isEmpty() || matchesDictation()

        // Verify both the caret and the dictated suffix before changing any text.
        // Never request text from before this dictation.
        var common=written.commonPrefixWith(text).length
        if(common in 1 until written.length && written[common-1].isHighSurrogate())common--
        val replace=written.length-common
        if(!matchesDictation(replace))return false
        if(replace>0)connection.setSelection(end-replace,end)
        connection.commitText(text.substring(common),1,null)
        cursor=end-replace+text.length-common
        written=text
        return true
    }
    fun endTyping(){
        cursor=null
        written=""
        finalOnly=false
    }
    override fun onServiceConnected(){connected=this}
    override fun onAccessibilityEvent(event:AccessibilityEvent?) {}
    override fun onInterrupt(){session?.cancelTyping()}
    override fun onUnbind(intent:android.content.Intent):Boolean {
        disconnect()
        return super.onUnbind(intent)
    }
    override fun onDestroy(){
        disconnect()
        super.onDestroy()
    }
    private fun disconnect(){
        session?.cancelTyping()
        attach(null)
        if(connected===this)connected=null
    }
}

private class VoiceButton(context:android.content.Context):ImageButton(context){
    private val pen=Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color=Color.WHITE
        strokeCap=Paint.Cap.ROUND
    }
    var languageCode=""
    private val caption=Paint(Paint.ANTI_ALIAS_FLAG).apply {
        color=Color.WHITE
        textAlign=Paint.Align.CENTER
        typeface=android.graphics.Typeface.DEFAULT_BOLD
    }
    private val heights=FloatArray(5)
    private var targets=FloatArray(5)
    private var lastSample=0L
    var metering=false
        set(value){
            field=value
            heights.fill(0f)
            targets.fill(0f)
            invalidate()
        }
    fun updateLevels(levels:FloatArray){
        if(!metering)return
        targets=levels
        lastSample=SystemClock.uptimeMillis()
        invalidate()
    }
    override fun onDraw(canvas:Canvas){
        super.onDraw(canvas)
        caption.textSize=width*.21f
        canvas.drawText(languageCode,width*.5f,height*.865f,caption)
        if(!metering)return
        val age=SystemClock.uptimeMillis()-lastSample
        val center=width/2f
        val baseline=height*.405f
        pen.strokeWidth=width*.068f
        var moving=false
        for(i in heights.indices){
            val target=if(age<180)targets[i] else 0f
            val delta=target-heights[i]
            if(kotlin.math.abs(delta)<.005f)heights[i]=target
            else{
                heights[i]+=delta*(if(delta>0).42f else .18f)
                moving=true
            }
            val x=center+(i-2)*width*.116f
            val h=heights[i]*width*(.236f-.047f*kotlin.math.abs(i-2))
            if(h<.5f)canvas.drawCircle(x,baseline,pen.strokeWidth/2,pen)
            else canvas.drawLine(x,baseline-h,x,baseline+h,pen)
        }
        if(moving || (age<180 && heights.any{it>0f}))postInvalidateOnAnimation()
    }
}
