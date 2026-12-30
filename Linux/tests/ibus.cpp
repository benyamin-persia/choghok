#include <QApplication>
#include <QPlainTextEdit>
#include <QLibrary>
#include <QTimer>
int main(int argc,char **argv){
    QApplication app(argc,argv);
    QLibrary lib(argv[1]);
    lib.setLoadHints(QLibrary::PreventUnloadHint);
    auto choose=reinterpret_cast<bool(*)(bool)>(lib.resolve("choose_input"));
    auto mark=reinterpret_cast<void(*)()>(lib.resolve("remember_input"));
    auto commit=reinterpret_cast<bool(*)(const char*)>(lib.resolve("commit_input"));
    if(!choose||!mark||!commit)return 2;
    QPlainTextEdit field;
    field.setWindowTitle("TestIBus");
    field.show();
    field.activateWindow();
    field.setFocus();
    QTimer::singleShot(500,[&]{
        if(!choose(true)){qWarning()<<"enable failed";app.exit(3);}
    });
    QTimer::singleShot(1800,[&]{
        mark();
        if(!commit("سلام از چغک"))qWarning()<<"no focused input";
    });
    QTimer::singleShot(2500,[&]{
        qInfo()<<field.toPlainText();
        bool ok=field.toPlainText()=="سلام از چغک";
        if(!choose(false))ok=false;
        app.exit(ok?0:4);
    });
    return app.exec();
}
