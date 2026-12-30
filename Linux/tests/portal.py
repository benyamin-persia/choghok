"""Run only on a private dbus-run-session bus, with an isolated PulseAudio source."""
import dbus
import dbus.service
import dbus.mainloop.glib
from gi.repository import GLib

dbus.mainloop.glib.DBusGMainLoop(set_as_default=True)
bus = dbus.SessionBus()
base = '/org/freedesktop/portal/desktop'
session = base + '/session/test/voice'
interface = 'org.freedesktop.portal.GlobalShortcuts'
name = dbus.service.BusName('org.freedesktop.portal.Desktop',bus=bus,do_not_queue=True)

class Request(dbus.service.Object):
    @dbus.service.signal('org.freedesktop.portal.Request',signature='ua{sv}')
    def Response(self,code,results):
        pass

class Portal(dbus.service.Object):
    def answer(self,sender,options,data):
        path = base + '/request/' + sender[1:].replace('.','_') + '/' + options['handle_token']
        req = Request(bus,path)
        GLib.timeout_add(60,lambda: req.Response(0,data))
        return dbus.ObjectPath(path)

    @dbus.service.method(interface,in_signature='a{sv}',out_signature='o',sender_keyword='sender')
    def CreateSession(self,options,sender):
        print('create',flush=True)
        return self.answer(sender,options,{'session_handle':session})

    @dbus.service.method(interface,in_signature='oa(sa{sv})sa{sv}',out_signature='o',sender_keyword='sender')
    def BindShortcuts(self,handle,shortcuts,parent,options,sender):
        assert handle==session and shortcuts[0][0]=='dictate'
        print('bind',shortcuts[0][1]['preferred_trigger'],flush=True)
        bound=dbus.Array([('dictate',{'trigger_description':'Ctrl + Alt + D'})],signature='(sa{sv})')
        GLib.timeout_add(650,lambda:self.Activated(session,'dictate',1,{}))
        GLib.timeout_add(3200,lambda:self.Activated(session,'dictate',2,{}))
        return self.answer(sender,options,{'shortcuts':bound})

    @dbus.service.signal(interface,signature='osta{sv}')
    def Activated(self,handle,shortcut,stamp,options):
        print('activate',stamp,flush=True)

portal=Portal(bus,base)
GLib.MainLoop().run()
