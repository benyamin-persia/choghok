package ir.choghokvoice.app

import android.animation.ValueAnimator
import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.graphics.Typeface
import android.os.Build
import android.os.Bundle
import android.util.SizeF
import android.util.TypedValue
import android.view.View
import android.widget.RemoteViews
import java.util.Locale

class VoiceWidget : AppWidgetProvider() {
    override fun onUpdate(context:Context, manager:AppWidgetManager, ids:IntArray){
        update(context,manager,ids)
    }

    override fun onAppWidgetOptionsChanged(context:Context, manager:AppWidgetManager, id:Int, options:Bundle){
        update(context,manager,intArrayOf(id))
    }

    companion object {
        private fun provider(context:Context)=ComponentName(context,VoiceWidget::class.java)
        private fun entry(context:Context)=ComponentName(context,context.packageName+".WidgetEntry")

        // Only the private alias may initiate recording. Ignore launcher history replays.
        fun isTap(context:Context,intent:Intent)=intent.component==entry(context) &&
            intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY==0

        fun pin(context:Context):Boolean=runCatching {
            val manager=AppWidgetManager.getInstance(context)
            if(!manager.isRequestPinAppWidgetSupported)return false
            val preview=Bundle().apply {
                putParcelable(AppWidgetManager.EXTRA_APPWIDGET_PREVIEW,views(context))
            }
            manager.requestPinAppWidget(provider(context),preview,null)
        }.getOrDefault(false)

        fun refresh(context:Context){
            val manager=AppWidgetManager.getInstance(context)
            update(context,manager,manager.getAppWidgetIds(provider(context)))
        }

        private fun update(context:Context,manager:AppWidgetManager,ids:IntArray){
            if(ids.isEmpty())return
            if(Build.VERSION.SDK_INT>=31){
                manager.updateAppWidget(ids,views(context,responsive=true))
            }else{
                for(id in ids){
                    val width=manager.getAppWidgetOptions(id).getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH)
                    manager.updateAppWidget(id,views(context,small=width in 1..109))
                }
            }
        }

        // Launchers can restrict custom fonts. Share one small text mask between sizes.
        private fun labelMask(context:Context,label:String,size:Float):Bitmap?{
            val metrics=context.resources.displayMetrics
            val face=Typeface.Builder(context.assets,"vazir.ttf")
                .setFontVariationSettings("'wght' 720").build() ?: return null
            val ink=Paint(Paint.ANTI_ALIAS_FLAG).apply {
                typeface=face
                textSize=TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_SP,size,metrics)
                    .coerceAtMost(25f*metrics.density)
            }
            val bounds=Rect()
            ink.getTextBounds(label,0,label.length,bounds)
            if(bounds.isEmpty || bounds.width()>150*metrics.density)return null
            val mask=Bitmap.createBitmap(bounds.width()+4,bounds.height()+4,Bitmap.Config.ALPHA_8)
            Canvas(mask).drawText(label,2f-bounds.left,2f-bounds.top,ink)
            return mask
        }

        private fun views(context:Context,responsive:Boolean=false,small:Boolean=false):RemoteViews{
            val prefs=context.getSharedPreferences("preferences",Context.MODE_PRIVATE)
            val english=when(prefs.getString("ui","fa")){
                "auto"->context.resources.configuration.locales[0].language!="fa"
                "en"->true
                else->false
            }
            val model=ModelStore(context){_,_->}
            val (code,name)=model.widgetLanguage(prefs.getString("speech","fa").orEmpty(),english)
            val nameMask=if(small)null else labelMask(context,name,20f)
            val motion=ValueAnimator.areAnimatorsEnabled()
            fun interval(id:Int)=if(motion)context.resources.getInteger(id) else Int.MAX_VALUE
            val tap=PendingIntent.getActivity(context,0,Intent().apply {
                component=entry(context)
                flags=Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP
            },PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
            fun layout(stacked:Boolean,compact:Boolean=false):RemoteViews{
                val resource=if(stacked)R.layout.voice_widget_small else R.layout.voice_widget
                return RemoteViews(context.packageName,resource).apply {
                    val label=if(compact)code.substringBefore('-').uppercase(Locale.ROOT) else name
                    val mask=if(compact)labelMask(context,label,14f) else nameMask
                    setViewVisibility(R.id.widget_language,if(mask!=null)View.GONE else View.VISIBLE)
                    setViewVisibility(R.id.widget_label,if(mask!=null)View.VISIBLE else View.GONE)
                    if(mask!=null)setImageViewBitmap(R.id.widget_label,mask)
                    else setTextViewText(R.id.widget_language,label)
                    setInt(R.id.widget_bird,"setFlipInterval",interval(R.integer.widget_bob_interval))
                    setInt(R.id.widget_eye,"setFlipInterval",interval(R.integer.widget_blink_interval))
                    if(stacked && Build.VERSION.SDK_INT>=31){
                        setViewLayoutHeight(R.id.widget_caption,if(compact)21f else 28f,TypedValue.COMPLEX_UNIT_DIP)
                        val dp=context.resources.displayMetrics.density
                        setViewPadding(R.id.widget_record,0,if(compact)0 else (7*dp).toInt(),0,if(compact)0 else (14*dp).toInt())
                    }
                    setContentDescription(R.id.widget_record,context.getString(R.string.widget_record_in,name))
                    setOnClickPendingIntent(R.id.widget_record,tap)
                }
            }
            if(responsive && Build.VERSION.SDK_INT>=31){
                return RemoteViews(mapOf(
                    SizeF(40f,40f) to layout(stacked=true,compact=true),
                    SizeF(110f,40f) to layout(stacked=false),
                    SizeF(64f,96f) to layout(stacked=true)
                ))
            }
            return layout(stacked=small,compact=small)
        }
    }
}
