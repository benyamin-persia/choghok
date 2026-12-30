#include <ibus.h>
#include <string>

// Registered only after explicit user selection. Never consume ordinary keystrokes.
typedef struct { IBusEngine parent; } ChoghokInput;
typedef struct { IBusEngineClass parent; } ChoghokInputClass;
G_DEFINE_TYPE(ChoghokInput,choghok_input,IBUS_TYPE_ENGINE)

static IBusBus *bus;
static IBusFactory *factory;
static IBusEngine *focused;
static unsigned long generation=1,selected=0;
static std::string previous;
static bool enabled=false;
static void leave(IBusEngine *e){
    if(focused==e){
        g_object_remove_weak_pointer(G_OBJECT(e),reinterpret_cast<gpointer*>(&focused));
        focused=nullptr;
        generation++;
    }
}
static void enter(IBusEngine *e){
    if(focused)leave(focused);
    focused=e;
    generation++;
    g_object_add_weak_pointer(G_OBJECT(e),reinterpret_cast<gpointer*>(&focused));
}
static gboolean pass(IBusEngine*,guint,guint,guint){return FALSE;}
static void choghok_input_init(ChoghokInput*){}
static void choghok_input_class_init(ChoghokInputClass *klass){
    auto k=IBUS_ENGINE_CLASS(klass);
    k->process_key_event=pass;
    k->focus_in=enter;
    k->focus_out=leave;
}
static std::string activeName(){
    auto current=ibus_bus_get_global_engine(bus);
    if(!current)return {};
    std::string name=ibus_engine_desc_get_name(current);
    g_object_unref(current);
    return name;
}
// The factory and the bus share a main context. A synchronous D-Bus switch
// would block delivery of CreateEngine to our own factory.
static bool selectEngine(const char* name){
    struct Wait {GMainLoop* loop; gboolean success;} state{g_main_loop_new(nullptr,FALSE),FALSE};
    ibus_bus_set_global_engine_async(bus,name,2500,nullptr,
        [](GObject *object,GAsyncResult *result,gpointer data){
            auto state=static_cast<Wait*>(data);
            state->success=ibus_bus_set_global_engine_async_finish(IBUS_BUS(object),result,nullptr);
            g_main_loop_quit(state->loop);
        },&state);
    g_main_loop_run(state.loop);
    g_main_loop_unref(state.loop);
    return state.success;
}
extern "C" bool choose_input(bool on){
    if(!on&&!enabled)return true;
    if(!bus){ibus_init();bus=ibus_bus_new();}
    if(!ibus_bus_is_connected(bus))return false;
    if(!on){
        enabled=false;
        if(!previous.empty()&&activeName()=="choghok")
            return selectEngine(previous.c_str());
        return true;
    }
    if(!factory){
        factory=ibus_factory_new(ibus_bus_get_connection(bus));
        ibus_factory_add_engine(factory,"choghok",choghok_input_get_type());
        auto component=ibus_component_new("fun.choghok.Input","Choghok","0.2.1","GPL-3.0","Choghok",
            "https://choghok.fun/","","");
        ibus_component_add_engine(component,ibus_engine_desc_new("choghok","Choghok","Voice typing","fa",
            "GPL-3.0","Choghok","","default"));
        auto ok=ibus_bus_register_component(bus,component);
        g_object_unref(component);
        if(!ok)return false;
    }
    auto name=activeName();
    if(name.empty())return false;
    if(name!="choghok")previous=name;
    enabled=selectEngine("choghok");
    return enabled;
}
extern "C" void remember_input(){selected=enabled&&focused?generation:0;}
extern "C" bool commit_input(const char *text){
    if(!enabled||!focused||selected!=generation||!ibus_bus_is_connected(bus))return false;
    selected=0;
    guint purpose=0,hints=0;
    ibus_engine_get_content_type(focused,&purpose,&hints);
    if(purpose==IBUS_INPUT_PURPOSE_PASSWORD||purpose==IBUS_INPUT_PURPOSE_PIN)return false;
    ibus_engine_commit_text(focused,ibus_text_new_from_string(text));
    return true;
}
