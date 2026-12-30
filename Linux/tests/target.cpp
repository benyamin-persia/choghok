#include <QApplication>
#include <QPlainTextEdit>
#include <QFile>
int main(int argc,char **argv){
    QApplication app(argc,argv);
    QPlainTextEdit field;
    field.setWindowTitle("TestTarget");
    QObject::connect(&field,&QPlainTextEdit::textChanged,[&]{
        QFile f("received.txt");f.open(QIODevice::WriteOnly);f.write(field.toPlainText().toUtf8());
    });
    field.show();
    return app.exec();
}
